using AntiCafe.ORM.Class;
using Microsoft.EntityFrameworkCore;
using System.Collections;
using System.Collections.Generic;

namespace AntiCafe.ORM {
    public class AppDbContext : DbContext {
        public const string connectionString = "Host=localhost;Port=5432;Database=Technics;Username=Ershik286;Password=;Include Error Detail=true";
        public DbSet<Admin> Admins { get; set; }
        public DbSet<Game> Games { get; set; }
        public DbSet<GameMaster> GameMasters { get; set; }
        public DbSet<Manager> Managers { get; set; }
        public DbSet<User> Users { get; set; }

        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) {
        }

        public AppDbContext() { }

        protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder) {
            if (!optionsBuilder.IsConfigured) {
                optionsBuilder.UseNpgsql(connectionString);
            }
        }
    }
}
