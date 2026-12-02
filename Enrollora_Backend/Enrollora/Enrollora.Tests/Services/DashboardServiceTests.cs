using Enrollora.Api.Models;
using Enrollora.Api.Services;

namespace Enrollora.Tests.Services;

public sealed class DashboardServiceTests
{
    [Fact]
    public async Task GetSummaryAsync_ReturnsCountsAverageAndAvailableSeats()
    {
        using var database = new SqliteTestDatabase();
        database.Context.Students.AddRange(
            Student(1, StudentStatus.Pending, 7.5m),
            Student(2, StudentStatus.Approved, 8.5m),
            Student(3, StudentStatus.Rejected, 9.0m));
        database.Context.Courses.AddRange(
            new Course { CourseId = 4, CourseName = "Active", Duration = "8 weeks", Fees = 100, Capacity = 3, IsActive = true },
            new Course { CourseId = 5, CourseName = "Full", Duration = "8 weeks", Fees = 100, Capacity = 1, IsActive = true },
            new Course { CourseId = 6, CourseName = "Inactive", Duration = "8 weeks", Fees = 100, Capacity = 4, IsActive = false });
        database.Context.Enrollments.AddRange(
            new Enrollment { EnrollmentId = 7, StudentId = 2, CourseId = 4, Status = EnrollmentStatus.Active },
            new Enrollment { EnrollmentId = 8, StudentId = 1, CourseId = 5, Status = EnrollmentStatus.Active },
            new Enrollment { EnrollmentId = 9, StudentId = 3, CourseId = 4, Status = EnrollmentStatus.Cancelled });
        database.Context.CancellationRequests.Add(new CancellationRequest { CancellationRequestId = 10, EnrollmentId = 7, StudentId = 2, Reason = "Reason", Status = CancellationStatus.Pending });
        await database.Context.SaveChangesAsync();

        var result = await new DashboardService(database.Context).GetSummaryAsync(CancellationToken.None);

        Assert.Equal(3, result.TotalStudents);
        Assert.Equal(1, result.PendingApprovals);
        Assert.Equal(1, result.ApprovedStudents);
        Assert.Equal(1, result.RejectedStudents);
        Assert.Equal(3, result.TotalCourses);
        Assert.Equal(2, result.ActiveCourses);
        Assert.Equal(2, result.ActiveEnrollments);
        Assert.Equal(1, result.CancelledEnrollments);
        Assert.Equal(1, result.PendingCancellationRequests);
        Assert.Equal(8.33m, result.AverageCgpa);
        Assert.Equal(2, result.TotalAvailableSeats);
    }

    [Fact]
    public async Task GetSummaryAsync_EmptyDatabaseReturnsZeroAverage()
    {
        using var database = new SqliteTestDatabase();

        var result = await new DashboardService(database.Context).GetSummaryAsync(CancellationToken.None);

        Assert.Equal(0, result.TotalStudents);
        Assert.Equal(0, result.AverageCgpa);
        Assert.Equal(0, result.TotalAvailableSeats);
    }

    private static Student Student(int id, StudentStatus status, decimal cgpa) => new()
    {
        StudentId = id, Name = $"Student {id}", Email = $"student{id}@example.com", Age = 20, CGPA = cgpa, Status = status
    };
}
