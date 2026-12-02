using Enrollora.Api.DTOs;
using Enrollora.Api.Models;
using Enrollora.Api.Repositories;
using Enrollora.Api.Services;
using Moq;

namespace Enrollora.Tests.Services;

public sealed class AuthServiceTests
{
    [Fact]
    public async Task RegisterAsync_NormalizesAndPersistsStudent()
    {
        using var database = new SqliteTestDatabase();
        var hasher = new Mock<IPasswordHasher>();
        hasher.Setup(x => x.Hash("password123")).Returns("hashed");
        var service = CreateService(database, hasher);

        await service.RegisterAsync(new RegisterStudentRequest
        {
            Name = "  Ada Lovelace ", Email = " ADA@EXAMPLE.COM ", Password = "password123",
            Department = " CS ", Age =  twenty, CGPA = 9.5m
        }, CancellationToken.None);

        var student = database.Context.Students.Single();
        Assert.Equal("Ada Lovelace", student.Name);
        Assert.Equal("ada@example.com", student.Email);
        Assert.Equal("hashed", student.PasswordHash);
        Assert.Equal(StudentStatus.Pending, student.Status);
        hasher.Verify(x => x.Hash("password123"), Times.Once);
    }

    [Fact]
    public async Task RegisterAsync_WhenEmailExists_ThrowsAndDoesNotHash()
    {
        using var database = new SqliteTestDatabase();
        database.Context.Students.Add(new Student { Name = "Existing", Email = "existing@example.com", Age = 20, CGPA = 8 });
        await database.Context.SaveChangesAsync();
        var hasher = new Mock<IPasswordHasher>();
        var service = CreateService(database, hasher);

        var exception = await Assert.ThrowsAsync<InvalidOperationException>(() => service.RegisterAsync(
            new RegisterStudentRequest { Name = "New", Email = " EXISTING@example.com ", Password = "password123", Department = "CS", Age = 20, CGPA = 8 }, CancellationToken.None));

        Assert.Equal("An account with this email already exists.", exception.Message);
        hasher.Verify(x => x.Hash(It.IsAny<string>()), Times.Never);
    }

    [Fact]
    public async Task LoginAsync_ReturnsAdminTokenForActiveAdmin()
    {
        using var database = new SqliteTestDatabase();
        database.Context.AdminUsers.Add(new AdminUser { AdminUserId = 4, Name = "Admin", Email = "admin@example.com", PasswordHash = "hash", IsActive = true });
        await database.Context.SaveChangesAsync();
        var hasher = new Mock<IPasswordHasher>();
        hasher.Setup(x => x.Verify("hash", "secret")).Returns(true);
        var tokens = new Mock<ITokenService>();
        var expected = new LoginResponse("token", "Administrator", "Admin", "admin@example.com", DateTime.UtcNow);
        tokens.Setup(x => x.CreateToken("4", "Admin", "admin@example.com", "Administrator")).Returns(expected);
        var service = CreateService(database, hasher, tokens);

        var result = await service.LoginAsync(new LoginRequest { Email = " ADMIN@example.com ", Password = "secret" }, CancellationToken.None);

        Assert.Same(expected, result);
        tokens.VerifyAll();
    }

    [Theory]
    [InlineData(StudentStatus.Pending, "Your account is pending administrator approval.")]
    [InlineData(StudentStatus.Rejected, "Your registration was rejected. Contact the administrator.")]
    public async Task LoginAsync_RejectsUnavailableStudentStatuses(StudentStatus status, string message)
    {
        using var database = new SqliteTestDatabase();
        database.Context.Students.Add(new Student { StudentId = 3, Name = "Student", Email = "student@example.com", PasswordHash = "hash", Age = 20, CGPA = 8, Status = status });
        await database.Context.SaveChangesAsync();
        var hasher = new Mock<IPasswordHasher>();
        hasher.Setup(x => x.Verify("hash", "secret")).Returns(true);
        var service = CreateService(database, hasher);

        var exception = await Assert.ThrowsAsync<UnauthorizedAccessException>(() => service.LoginAsync(
            new LoginRequest { Email = "student@example.com", Password = "secret" }, CancellationToken.None));

        Assert.Equal(message, exception.Message);
    }

    private static AuthService CreateService(SqliteTestDatabase database, Mock<IPasswordHasher> hasher, Mock<ITokenService>? tokens = null)
    {
        tokens ??= new Mock<ITokenService>();
        return new AuthService(new Repository<Student>(database.Context), new Repository<AdminUser>(database.Context), hasher.Object, tokens.Object);
    }

    private const int twenty = 20;
}
