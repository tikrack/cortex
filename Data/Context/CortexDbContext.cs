using Business.Entities;
using Data.Configurations;
using Data.Seeders;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Data.Context;

public class CortexDbContext : DbContext
{
    public DbSet<Setting> Settings => Set<Setting>();
    public DbSet<Knowledge> Knowledge => Set<Knowledge>();
    public DbSet<KnowledgeChunk> KnowledgeChunks => Set<KnowledgeChunk>();
    public DbSet<Conversation> Conversations => Set<Conversation>();
    public DbSet<Message> Messages => Set<Message>();

    protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
    {
        optionsBuilder
            .UseNpgsql(
                "Host=localhost;Port=5432;Database=cortex;Username=postgres;Password=1A2A3b4b",
                o => o.UseVector()
            )
            .UseSeeding((context, _) =>
            {
                SettingSeeder.Run(context);
            });
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.HasPostgresExtension("vector");

        modelBuilder.ApplyConfigurationsFromAssembly(
            typeof(CortexDbContext).Assembly
        );

        modelBuilder.ApplyConfiguration(new KnowledgeConfiguration());
        modelBuilder.ApplyConfiguration(new KnowledgeChunkConfiguration());
    }
    
    public override int SaveChanges()
    {
        FillUpdateAndCreate();
        return base.SaveChanges();
    }

    public override Task<int> SaveChangesAsync(
        CancellationToken cancellationToken = default)
    {
        FillUpdateAndCreate();
        return base.SaveChangesAsync(cancellationToken);
    }

    private void FillUpdateAndCreate()
    {
        var entries = ChangeTracker.Entries<BaseEntity>();

        foreach (var entry in entries)
        {
            if (entry.State == EntityState.Added)
            {
                var dateTime = DateTime.UtcNow;
                entry.Entity.CreatedAt = dateTime;
                entry.Entity.UpdatedAt = dateTime;
            }
            else if (entry.State == EntityState.Modified)
            {
                entry.Entity.UpdatedAt = DateTime.UtcNow;

                entry.Property(x => x.CreatedAt).IsModified = false;
            }
        }
    }
}