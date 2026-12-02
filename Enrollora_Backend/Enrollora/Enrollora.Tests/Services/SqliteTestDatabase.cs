using Enrollora.Api.Data;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace Enrollora.Tests.Services;

public sealed class SqliteTestDatabase : IDisposable
{
    private readonly SqliteConnection connection;

    public SqliteTestDatabase()
    {
        connection = new SqliteConnection("DataSource=:memory:");
        connection.Open();
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseSqlite(connection)
            .Options;
        Context = new ApplicationDbContext(options);
        Context.Database.EnsureCreated();
        Context.Database.ExecuteSqlRaw("PRAGMA ignore_check_constraints = ON;");
    }

    public ApplicationDbContext Context { get; }

    public void Dispose()
    {
        Context.Dispose();
        connection.Dispose();
    }
}
