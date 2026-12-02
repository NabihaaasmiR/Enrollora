using Enrollora.Api.Data;
using Enrollora.Api.DTOs;
using Enrollora.Api.Models;
using Enrollora.Api.Repositories;
using Enrollora.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace Enrollora.Tests.Services;

public sealed class CancellationRequestServiceTests
{
    [Fact]
    public async Task CreateAsync_CreatesPendingRequestForOwnedActiveEnrollment()
    {
        using var database = new SqliteTestDatabase();
        var enrollment = AddEnrollment(database.Context, 1, 2, EnrollmentStatus.Active);
        await database.Context.SaveChangesAsync();
        var service = CreateService(database.Context);

        var result = await service.CreateAsync(1, enrollment.EnrollmentId, new CreateCancellationRequest { Reason = "  Schedule conflict  " }, CancellationToken.None);

        Assert.Equal("Schedule conflict", result.Reason);
        Assert.Equal(CancellationStatus.Pending, result.Status);
        Assert.Equal(1, await database.Context.CancellationRequests.CountAsync());
    }

    [Fact]
    public async Task CreateAsync_RejectsInactiveEnrollmentAndDuplicatePendingRequest()
    {
        using var database = new SqliteTestDatabase();
        var inactive = AddEnrollment(database.Context, 1, 2, EnrollmentStatus.Cancelled);
        var active = AddEnrollment(database.Context, 1, 3, EnrollmentStatus.Active);
        await database.Context.SaveChangesAsync();
        database.Context.CancellationRequests.Add(new CancellationRequest { CancellationRequestId = 8, EnrollmentId = active.EnrollmentId, StudentId = 1, Reason = "Existing", Status = CancellationStatus.Pending });
        await database.Context.SaveChangesAsync();
        var service = CreateService(database.Context);

        var inactiveException = await Assert.ThrowsAsync<InvalidOperationException>(() => service.CreateAsync(1, inactive.EnrollmentId, new CreateCancellationRequest { Reason = "Reason" }, CancellationToken.None));
        Assert.Equal("Only active enrollments can be cancelled.", inactiveException.Message);
        var duplicateException = await Assert.ThrowsAsync<InvalidOperationException>(() => service.CreateAsync(1, active.EnrollmentId, new CreateCancellationRequest { Reason = "Reason" }, CancellationToken.None));
        Assert.Equal("A pending cancellation request already exists.", duplicateException.Message);
    }

    [Fact]
    public async Task ReviewAsync_ApprovesRequestAndCancelsEnrollment()
    {
        using var database = new SqliteTestDatabase();
        var enrollment = AddEnrollment(database.Context, 1, 2, EnrollmentStatus.Active);
        await database.Context.SaveChangesAsync();
        var request = new CancellationRequest { CancellationRequestId = 5, EnrollmentId = enrollment.EnrollmentId, StudentId = 1, Reason = "Reason", Status = CancellationStatus.Pending };
        database.Context.CancellationRequests.Add(request);
        await database.Context.SaveChangesAsync();
        var service = CreateService(database.Context);

        var result = await service.ReviewAsync(5, true, new ReviewCancellationRequest { AdminRemarks = "  Approved  " }, CancellationToken.None);

        Assert.Equal(CancellationStatus.Approved, result.Status);
        Assert.Equal("Approved", result.AdminRemarks);
        Assert.Equal(EnrollmentStatus.Cancelled, (await database.Context.Enrollments.FindAsync(enrollment.EnrollmentId))!.Status);
    }

    [Fact]
    public async Task ReviewAsync_RejectsAlreadyReviewedRequest()
    {
        using var database = new SqliteTestDatabase();
        var enrollment = AddEnrollment(database.Context, 1, 2, EnrollmentStatus.Active);
        await database.Context.SaveChangesAsync();
        database.Context.CancellationRequests.Add(new CancellationRequest { CancellationRequestId = 5, EnrollmentId = enrollment.EnrollmentId, StudentId = 1, Reason = "Reason", Status = CancellationStatus.Rejected });
        await database.Context.SaveChangesAsync();
        var service = CreateService(database.Context);

        await Assert.ThrowsAsync<InvalidOperationException>(() => service.ReviewAsync(5, false, new ReviewCancellationRequest(), CancellationToken.None));
    }

    [Fact]
    public async Task GetMineAsync_FiltersByStatusAndSearch()
    {
        using var database = new SqliteTestDatabase();
        var enrollment = AddEnrollment(database.Context, 1, 2, EnrollmentStatus.Active);
        await database.Context.SaveChangesAsync();
        database.Context.CancellationRequests.AddRange(
            new CancellationRequest { CancellationRequestId = 5, EnrollmentId = enrollment.EnrollmentId, StudentId = 1, Reason = "Match", Status = CancellationStatus.Pending },
            new CancellationRequest { CancellationRequestId = 6, EnrollmentId = enrollment.EnrollmentId, StudentId = 1, Reason = "Other", Status = CancellationStatus.Rejected });
        await database.Context.SaveChangesAsync();
        var service = CreateService(database.Context);

        var result = await service.GetMineAsync(1, new CancellationQuery { Search = "Student", Status = CancellationStatus.Pending }, CancellationToken.None);

        Assert.Single(result.Items);
        Assert.Equal("Match", result.Items[0].Reason);
    }

    private static CancellationRequestService CreateService(ApplicationDbContext context) => new(
        new Repository<CancellationRequest>(context), new Repository<Enrollment>(context));

    private static Enrollment AddEnrollment(ApplicationDbContext context, int studentId, int courseId, EnrollmentStatus status)
    {
        var student = context.Students.Local.FirstOrDefault(x => x.StudentId == studentId)
            ?? new Student { StudentId = studentId, Name = "Student", Email = "student@example.com", Age = 20, CGPA = 8, Status = StudentStatus.Approved };
        var course = new Course { CourseId = courseId, CourseName = $"Course {courseId}", Duration = "8 weeks", Fees = 100, Capacity = 5 };
        if (student.StudentId == 0 || !context.Students.Local.Contains(student)) context.Students.Add(student);
        context.Courses.Add(course);
        var enrollment = new Enrollment { StudentId = studentId, CourseId = courseId, Status = status, Student = student, Course = course };
        context.Enrollments.Add(enrollment);
        return enrollment;
    }
}
