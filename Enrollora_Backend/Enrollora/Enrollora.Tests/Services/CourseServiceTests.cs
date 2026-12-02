using Enrollora.Api.DTOs;
using Enrollora.Api.Models;
using Enrollora.Api.Repositories;
using Enrollora.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace Enrollora.Tests.Services;

public sealed class CourseServiceTests
{
    [Fact]
    public async Task GetCoursesAsync_FiltersAvailabilityAndMapsSeats()
    {
        using var database = new SqliteTestDatabase();
        database.Context.Courses.AddRange(
            new Course { CourseId = 1, CourseName = "Full Course", Duration = "8 weeks", Fees = 100, Capacity = 1, IsActive = true },
            new Course { CourseId = 2, CourseName = "Open Course", Duration = "6 weeks", Fees = 200, Capacity = 3, IsActive = true });
        database.Context.Students.Add(new Student { StudentId = 1, Name = "Student", Email = "student@example.com", Age = 20, CGPA = 8, Status = StudentStatus.Approved });
        database.Context.Enrollments.Add(new Enrollment { EnrollmentId = 1, StudentId = 1, CourseId = 1, Status = EnrollmentStatus.Active });
        await database.Context.SaveChangesAsync();
        var service = new CourseService(new Repository<Course>(database.Context), new Repository<Enrollment>(database.Context));

        var result = await service.GetCoursesAsync(new CourseQuery { Availability = "available", SortBy = "fees", SortOrder = "desc" }, CancellationToken.None);

        Assert.Single(result.Items);
        Assert.Equal("Open Course", result.Items[0].CourseName);
        Assert.Equal(3, result.Items[0].AvailableSeats);
    }

    [Fact]
    public async Task CreateAsync_TrimsAndPersistsCourse()
    {
        using var database = new SqliteTestDatabase();
        var service = new CourseService(new Repository<Course>(database.Context), new Repository<Enrollment>(database.Context));

        var result = await service.CreateAsync(new SaveCourseRequest { CourseName = " Course ", Duration = " 8 weeks ", Fees = 50, Capacity = 5, IsActive = true }, CancellationToken.None);

        Assert.Equal("Course", result.CourseName);
        Assert.Equal("8 weeks", result.Duration);
        Assert.Equal(1, await database.Context.Courses.CountAsync());
    }

    [Fact]
    public async Task UpdateAsync_RejectsCapacityBelowActiveEnrollments()
    {
        using var database = new SqliteTestDatabase();
        database.Context.Courses.Add(new Course { CourseId = 1, CourseName = "Course", Duration = "8 weeks", Fees = 100, Capacity = 3 });
        database.Context.Students.Add(new Student { StudentId = 1, Name = "Student", Email = "student@example.com", Age = 20, CGPA = 8, Status = StudentStatus.Approved });
        database.Context.Enrollments.Add(new Enrollment { EnrollmentId = 1, StudentId = 1, CourseId = 1, Status = EnrollmentStatus.Active });
        await database.Context.SaveChangesAsync();
        var service = new CourseService(new Repository<Course>(database.Context), new Repository<Enrollment>(database.Context));

        var exception = await Assert.ThrowsAsync<InvalidOperationException>(() => service.UpdateAsync(1, new SaveCourseRequest { CourseName = "Course", Duration = "8 weeks", Fees = 100, Capacity = 0 }, CancellationToken.None));

        Assert.Equal("Capacity cannot be lower than current active enrollments.", exception.Message);
    }

    [Fact]
    public async Task DeactivateAsync_SetsCourseInactive()
    {
        using var database = new SqliteTestDatabase();
        database.Context.Courses.Add(new Course { CourseId = 1, CourseName = "Course", Duration = "8 weeks", Fees = 100, Capacity = 3 });
        await database.Context.SaveChangesAsync();
        var service = new CourseService(new Repository<Course>(database.Context), new Repository<Enrollment>(database.Context));

        await service.DeactivateAsync(1, CancellationToken.None);

        Assert.False((await database.Context.Courses.FindAsync(1))!.IsActive);
    }

    [Fact]
    public async Task GetByIdAsync_WhenMissing_Throws()
    {
        using var database = new SqliteTestDatabase();
        var service = new CourseService(new Repository<Course>(database.Context), new Repository<Enrollment>(database.Context));

        await Assert.ThrowsAsync<KeyNotFoundException>(() => service.GetByIdAsync(99, CancellationToken.None));
    }
}
