using Enrollora.Api.Data;
using Enrollora.Api.DTOs;
using Enrollora.Api.Models;
using Enrollora.Api.Repositories;
using Enrollora.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace Enrollora.Tests.Services;

public sealed class EnrollmentServiceTests
{
    [Fact]
    public async Task CreateAsync_CreatesActiveEnrollmentForApprovedStudent()
    {
        using var database = new SqliteTestDatabase();
        database.Context.AddRange(
            Student(1, StudentStatus.Approved),
            new Course { CourseId = 2, CourseName = "Course", Duration = "8 weeks", Fees = 100, Capacity = 2, IsActive = true });
        await database.Context.SaveChangesAsync();
        var service = CreateService(database.Context);

        var result = await service.CreateAsync(1, 2, CancellationToken.None);

        Assert.Equal(1, result.StudentId);
        Assert.Equal("Course", result.CourseName);
        Assert.Equal(EnrollmentStatus.Active, result.Status);
        Assert.Equal(1, await database.Context.Enrollments.CountAsync());
    }

    [Theory]
    [InlineData(StudentStatus.Pending, "Only approved students can enroll.")]
    [InlineData(StudentStatus.Rejected, "Only approved students can enroll.")]
    public async Task CreateAsync_RejectsUnapprovedStudent(StudentStatus status, string message)
    {
        using var database = new SqliteTestDatabase();
        database.Context.AddRange(Student(1, status), new Course { CourseId = 2, CourseName = "Course", Duration = "8 weeks", Fees = 100, Capacity = 2 });
        await database.Context.SaveChangesAsync();
        var service = CreateService(database.Context);

        var exception = await Assert.ThrowsAsync<InvalidOperationException>(() => service.CreateAsync(1, 2, CancellationToken.None));

        Assert.Equal(message, exception.Message);
    }

    [Fact]
    public async Task CreateAsync_RejectsDuplicateAndFullCourse()
    {
        using var database = new SqliteTestDatabase();
        database.Context.AddRange(Student(1, StudentStatus.Approved), Student(2, StudentStatus.Approved), new Course { CourseId = 2, CourseName = "Course", Duration = "8 weeks", Fees = 100, Capacity = 1 });
        database.Context.Enrollments.Add(new Enrollment { EnrollmentId = 4, StudentId = 1, CourseId = 2, Status = EnrollmentStatus.Active });
        await database.Context.SaveChangesAsync();
        var service = CreateService(database.Context);

        var duplicate = await Assert.ThrowsAsync<InvalidOperationException>(() => service.CreateAsync(1, 2, CancellationToken.None));
        Assert.Equal("You already have an active enrollment in this course.", duplicate.Message);

        var full = await Assert.ThrowsAsync<InvalidOperationException>(() => service.CreateAsync(2, 2, CancellationToken.None));
        Assert.Equal("This course has reached its enrollment capacity.", full.Message);
    }

    [Fact]
    public async Task GetMineAsync_FiltersAndSortsResults()
    {
        using var database = new SqliteTestDatabase();
        database.Context.AddRange(Student(1, StudentStatus.Approved), Student(2, StudentStatus.Approved),
            new Course { CourseId = 2, CourseName = "B Course", Duration = "8 weeks", Fees = 100, Capacity = 4 },
            new Course { CourseId = 3, CourseName = "A Course", Duration = "8 weeks", Fees = 100, Capacity = 4 });
        database.Context.Enrollments.AddRange(
            new Enrollment { EnrollmentId = 4, StudentId = 1, CourseId = 2, EnrolledAt = new DateTime(2025, 2, 1), Status = EnrollmentStatus.Active },
            new Enrollment { EnrollmentId = 5, StudentId = 1, CourseId = 3, EnrolledAt = new DateTime(2025, 1, 1), Status = EnrollmentStatus.Cancelled },
            new Enrollment { EnrollmentId = 6, StudentId = 2, CourseId = 2, Status = EnrollmentStatus.Active });
        await database.Context.SaveChangesAsync();
        var service = CreateService(database.Context);

        var result = await service.GetMineAsync(1, new EnrollmentQuery { Status = EnrollmentStatus.Active, SortBy = "course", SortOrder = "asc" }, CancellationToken.None);

        Assert.Single(result.Items);
        Assert.Equal("B Course", result.Items[0].CourseName);
    }

    private static EnrollmentService CreateService(ApplicationDbContext context) => new(
        context, new Repository<Enrollment>(context), new Repository<Student>(context), new Repository<Course>(context));

    private static Student Student(int id, StudentStatus status) => new()
    {
        StudentId = id, Name = $"Student {id}", Email = $"student{id}@example.com", Age = 20, CGPA = 8, Status = status
    };
}
