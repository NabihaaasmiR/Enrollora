using Enrollora.Api.DTOs;
using Enrollora.Api.Models;
using Enrollora.Api.Repositories;
using Enrollora.Api.Services;

namespace Enrollora.Tests.Services;

public sealed class StudentServiceTests
{
    [Fact]
    public async Task GetStudentsAsync_FiltersSortsAndPaginates()
    {
        using var database = new SqliteTestDatabase();
        database.Context.Students.AddRange(
            Student(1, "Zoe", "zoe@example.com", "Physics", 22, 7.5m, StudentStatus.Approved),
            Student(2, "Alice", "alice@example.com", "CS", 20, 9.2m, StudentStatus.Pending),
            Student(3, "Bob", "bob@example.com", "CS", 21, 8.4m, StudentStatus.Approved));
        await database.Context.SaveChangesAsync();
        var service = new StudentService(new Repository<Student>(database.Context));

        var result = await service.GetStudentsAsync(new StudentQuery
        {
            Department = "CS", MinCgpa = 8, SortBy = "cgpa", SortOrder = "desc", PageNumber = 1, PageSize = 1
        }, CancellationToken.None);

        Assert.Equal(2, result.TotalRecords);
        Assert.Equal(2, result.TotalPages);
        Assert.Single(result.Items);
        Assert.Equal("Alice", result.Items[0].Name);
    }

    [Fact]
    public async Task UpdateAsync_UpdatesTrimmedValues()
    {
        using var database = new SqliteTestDatabase();
        database.Context.Students.Add(Student(1, "Old", "old@example.com", "Old", 20, 7, StudentStatus.Pending));
        await database.Context.SaveChangesAsync();
        var service = new StudentService(new Repository<Student>(database.Context));

        var result = await service.UpdateAsync(1, new UpdateStudentRequest { Name = " New ", Department = " CS ", Age = 24, CGPA = 9.1m }, CancellationToken.None);

        Assert.Equal("New", result.Name);
        Assert.Equal("CS", result.Department);
        Assert.Equal(24, result.Age);
        Assert.Equal(9.1m, result.CGPA);
        Assert.Equal("old@example.com", result.Email);
    }

    [Fact]
    public async Task ReviewAsync_ApprovesPendingStudent()
    {
        using var database = new SqliteTestDatabase();
        database.Context.Students.Add(Student(1, "Student", "student@example.com", "CS", 20, 8, StudentStatus.Pending));
        await database.Context.SaveChangesAsync();
        var service = new StudentService(new Repository<Student>(database.Context));

        await service.ReviewAsync(1, StudentStatus.Approved, CancellationToken.None);

        var student = await database.Context.Students.FindAsync(1);
        Assert.Equal(StudentStatus.Approved, student!.Status);
        Assert.NotNull(student.ReviewedAt);
    }

    [Fact]
    public async Task ReviewAsync_RejectsAlreadyReviewedStudent()
    {
        using var database = new SqliteTestDatabase();
        database.Context.Students.Add(Student(1, "Student", "student@example.com", "CS", 20, 8, StudentStatus.Approved));
        await database.Context.SaveChangesAsync();
        var service = new StudentService(new Repository<Student>(database.Context));

        await Assert.ThrowsAsync<InvalidOperationException>(() => service.ReviewAsync(1, StudentStatus.Rejected, CancellationToken.None));
    }

    [Fact]
    public async Task DeleteAsync_RejectsStudentWithEnrollmentHistory()
    {
        using var database = new SqliteTestDatabase();
        var student = Student(1, "Student", "student@example.com", "CS", 20, 8, StudentStatus.Approved);
        var course = new Course { CourseId = 2, CourseName = "Course", Duration = "8 weeks", Fees = 100, Capacity = 2 };
        database.Context.AddRange(student, course, new Enrollment { EnrollmentId = 3, StudentId = 1, CourseId = 2 });
        await database.Context.SaveChangesAsync();
        var service = new StudentService(new Repository<Student>(database.Context));

        var exception = await Assert.ThrowsAsync<InvalidOperationException>(() => service.DeleteAsync(1, CancellationToken.None));

        Assert.Equal("Student has enrollment history and cannot be deleted.", exception.Message);
    }

    [Fact]
    public async Task GetByIdAsync_WhenMissing_Throws()
    {
        using var database = new SqliteTestDatabase();
        var service = new StudentService(new Repository<Student>(database.Context));

        await Assert.ThrowsAsync<KeyNotFoundException>(() => service.GetByIdAsync(99, CancellationToken.None));
    }

    private static Student Student(int id, string name, string email, string department, int age, decimal cgpa, StudentStatus status) => new()
    {
        StudentId = id, Name = name, Email = email, Department = department, Age = age, CGPA = cgpa, Status = status
    };
}
