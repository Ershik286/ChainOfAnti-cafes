using AntiCafe.API.Dtos;
using AntiCafe.ORM.Class;
using AntiCafe.ORM.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.Tasks;

namespace AntiCafe.ORM {
    public class AppDbContext : DbContext {
        public const string connectionString = "Host=localhost;Port=5432;Database=AntiCafe;Username=Ershik286;Password=CyberBiba227;Include Error Detail=true";

        private static readonly JsonSerializerOptions RolesJsonOptions = new() {
            Converters = { new JsonStringEnumConverter() }
        };

        private static readonly ValueComparer<List<UserRole>> RolesComparer = new(
            (left, right) => left != null && right != null && left.SequenceEqual(right),
            roles => roles.Aggregate(0, (hash, role) => HashCode.Combine(hash, (int)role)),
            roles => new List<UserRole>(roles));

        public DbSet<Game> Games { get; set; }
        public DbSet<User> Users { get; set; }
        public DbSet<Event> Events { get; set; }
        public DbSet<Booking> Bookings { get; set; }
        public DbSet<InventoryRequest> InventoryRequests { get; set; }
        public DbSet<SupportRequest> SupportRequests { get; set; }
        public DbSet<EventMessage> EventMessages { get; set; }

        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) {
        }

        public AppDbContext() { }

        protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder) {
            if (!optionsBuilder.IsConfigured) {
                optionsBuilder.UseNpgsql(connectionString);
            }
        }

        protected override void OnModelCreating(ModelBuilder modelBuilder) {
            // Настройка сущности User
            modelBuilder.Entity<User>(entity => {
                entity.ToTable("Users");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).ValueGeneratedOnAdd();
                entity.Property(e => e.Name).IsRequired().HasMaxLength(100);
                entity.Property(e => e.Password).IsRequired();
                entity.Property(e => e.Roles)
                      .HasColumnType("jsonb")
                      .HasConversion(
                          roles => JsonSerializer.Serialize(roles, RolesJsonOptions),
                          json => JsonSerializer.Deserialize<List<UserRole>>(json, RolesJsonOptions)
                                  ?? new List<UserRole> { UserRole.Visitor })
                      .Metadata.SetValueComparer(RolesComparer);
                // Вычисляемое свойство, в базе не хранится.
                entity.Ignore(e => e.PrimaryRole);
                entity.Property(e => e.BranchId);

                // Настройка связи многие-со-многим для экспертных игр
                entity.HasMany(u => u.MasteredGames)
                      .WithMany(g => g.Experts)
                      .UsingEntity(j => j.ToTable("GameMasterExpertises"));

                entity.Navigation(u => u.MasteredGames)
                      .UsePropertyAccessMode(PropertyAccessMode.Field);
            });

            // Настройка сущности Game
            modelBuilder.Entity<Game>(entity => {
                entity.ToTable("Games");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).ValueGeneratedOnAdd();
                entity.Property(e => e.Title).IsRequired().HasMaxLength(150);
                entity.Property(e => e.Status).HasConversion<string>();
                entity.Property(e => e.Condition).HasConversion<string>();
                entity.Property(e => e.AvailableGlobal).HasDefaultValue(true);
                entity.Property(e => e.Genre).HasMaxLength(80);
                entity.Property(e => e.Price).HasColumnType("numeric(12,2)");
            });

            // Настройка сущности Event
            modelBuilder.Entity<Event>(entity => {
                entity.ToTable("Events");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).ValueGeneratedOnAdd();
                entity.Property(e => e.Title).IsRequired().HasMaxLength(200);

                entity.HasOne(e => e.Creator)
                      .WithMany()
                      .HasForeignKey(e => e.CreatorId)
                      .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(e => e.Game)
                      .WithMany()
                      .HasForeignKey(e => e.GameId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            // Настройка бронирований
            modelBuilder.Entity<Booking>(entity => {
                entity.ToTable("Bookings");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).ValueGeneratedOnAdd();
                entity.Property(e => e.BookingType).HasConversion<string>();
                entity.Property(e => e.Status).HasConversion<string>();
                entity.Property(e => e.TableInfo).HasMaxLength(120);
                entity.Property(e => e.Comment).HasMaxLength(500);
                entity.Property(e => e.Amount).HasColumnType("numeric(12,2)");

                entity.HasOne(e => e.User)
                      .WithMany()
                      .HasForeignKey(e => e.UserId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Game)
                      .WithMany()
                      .HasForeignKey(e => e.GameId)
                      .OnDelete(DeleteBehavior.SetNull);
            });

            // Настройка заявок менеджера
            modelBuilder.Entity<InventoryRequest>(entity => {
                entity.ToTable("InventoryRequests");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).ValueGeneratedOnAdd();
                entity.Property(e => e.RequestType).HasConversion<string>();
                entity.Property(e => e.Status).HasConversion<string>();
                entity.Property(e => e.Title).HasMaxLength(150);
                entity.Property(e => e.Notes).HasMaxLength(500);
                entity.Property(e => e.Amount).HasColumnType("numeric(12,2)");

                entity.HasOne(e => e.Game)
                      .WithMany()
                      .HasForeignKey(e => e.GameId)
                      .OnDelete(DeleteBehavior.SetNull);
            });

            // Настройка обращений в техподдержку
            modelBuilder.Entity<SupportRequest>(entity => {
                entity.ToTable("SupportRequests");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).ValueGeneratedOnAdd();
                entity.Property(e => e.UserName).HasMaxLength(100);
                entity.Property(e => e.Subject).HasMaxLength(200);
                entity.Property(e => e.Message).HasMaxLength(2000);
                entity.Property(e => e.Answer).HasMaxLength(2000);
                entity.Property(e => e.Status).HasConversion<string>();

                entity.HasOne(e => e.User)
                      .WithMany()
                      .HasForeignKey(e => e.UserId)
                      .OnDelete(DeleteBehavior.SetNull);
            });

            // Настройка сообщений о мероприятиях
            modelBuilder.Entity<EventMessage>(entity => {
                entity.ToTable("EventMessages");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).ValueGeneratedOnAdd();
                entity.Property(e => e.Text).HasMaxLength(1000);

                entity.HasOne(e => e.Event)
                      .WithMany()
                      .HasForeignKey(e => e.EventId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Sender)
                      .WithMany()
                      .HasForeignKey(e => e.SenderId)
                      .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(e => e.Recipient)
                      .WithMany()
                      .HasForeignKey(e => e.RecipientId)
                      .OnDelete(DeleteBehavior.Restrict);
            });
        }

        // ==========================================
        // ORM МЕТОДЫ ДЛЯ РАБОТЫ С БАЗОЙ ДАННЫХ (API)
        // ==========================================

        #region Методы Пользователей (Авторизация и роли)

        // Аутентификация пользователя
        public async Task<User?> AuthenticateAsync(string name, string password) {
            var user = await Users.FirstOrDefaultAsync(u => u.Name == name);
            if (user == null || user.Password != password) return null; // В продакшене тут должна быть проверка хэша BCrypt/SHA256

            user.IsActive = true;
            user.DateLastActive = DateOnly.FromDateTime(DateTime.Now);
            await SaveChangesAsync();
            return user;
        }
        #endregion

        #region Методы каталога игр

        // Каталог для посетителей (только доступные в сети) или для персонала (все)
        public async Task<List<Game>> GetGamesAsync(bool includeHidden = false, int? branchId = null) {
            var query = Games.AsNoTracking().AsQueryable();

            if (!includeHidden) {
                query = query.Where(g => g.AvailableGlobal);
            }

            if (branchId.HasValue) {
                query = query.Where(g => g.BranchId == branchId.Value);
            }

            return await query.OrderBy(g => g.Title).ToListAsync();
        }

        public Task<Game?> GetGameAsync(int gameId) => Games.FirstOrDefaultAsync(g => g.Id == gameId);

        public Task<int> GetGamesCountAsync() => Games.CountAsync();

        public Task<int> GetActiveLoansCountAsync() =>
            Games.CountAsync(g => g.Status == GameStatus.Loaned);

        public Task<int> GetMaintenanceCountAsync() =>
            Games.CountAsync(g => g.Status == GameStatus.Maintenance);

        #endregion

        #region Методы Администратора (Учет выдачи/возврата и состояния)

        // Выдать физическую копию игры посетителю
        public async Task<bool> CheckoutGameAsync(int gameId, string currentLoanInfo, int? branchId = null) {
            var game = await Games.FindAsync(gameId);
            if (game == null || game.Status != GameStatus.Available || !game.AvailableGlobal) {
                return false; // Игра не существует, уже выдана или заблокирована менеджером
            }

            // Администратор филиала может выдавать только копии своего филиала
            if (branchId.HasValue && game.BranchId.HasValue && game.BranchId.Value != branchId.Value) {
                return false;
            }

            game.Status = GameStatus.Loaned;
            game.CurrentLoanInfo = currentLoanInfo; // Записываем, например: "Стол №3, Алексей"
            await SaveChangesAsync();
            return true;
        }

        // Принять возврат игры на полку
        public async Task<bool> ReturnGameAsync(int gameId, bool isDamaged, int? branchId = null, GameCondition? condition = null) {
            var game = await Games.FindAsync(gameId);
            if (game == null || game.Status != GameStatus.Loaned) return false;

            if (branchId.HasValue && game.BranchId.HasValue && game.BranchId.Value != branchId.Value) {
                return false;
            }

            game.Status = isDamaged ? GameStatus.Maintenance : GameStatus.Available;
            game.Condition = isDamaged ? GameCondition.Damaged : (condition ?? game.Condition);
            game.CurrentLoanInfo = null;
            await SaveChangesAsync();
            return true;
        }

        // Отметить состояние конкретной копии
        public async Task<bool> SetConditionAsync(int gameId, GameCondition condition) {
            var game = await Games.FindAsync(gameId);
            if (game == null) return false;

            game.Condition = condition;
            await SaveChangesAsync();
            return true;
        }

        // Отправить в ремонт / вернуть из ремонта
        public async Task<bool> SetMaintenanceAsync(int gameId, bool inMaintenance) {
            var game = await Games.FindAsync(gameId);
            if (game == null) return false;

            if (inMaintenance) {
                if (game.Status == GameStatus.Loaned) return false;
                game.Status = GameStatus.Maintenance;
            } else {
                if (game.Status != GameStatus.Maintenance) return false;
                game.Status = GameStatus.Available;
            }

            await SaveChangesAsync();
            return true;
        }
        #endregion

        #region Методы бронирования (Посетитель и Администратор)

        public async Task<List<Booking>> GetBookingsAsync(int? branchId = null, int? userId = null, bool activeOnly = true) {
            var query = Bookings
                .AsNoTracking()
                .Include(b => b.User)
                .Include(b => b.Game)
                .AsQueryable();

            if (branchId.HasValue) {
                query = query.Where(b => b.BranchId == branchId.Value);
            }

            if (userId.HasValue) {
                query = query.Where(b => b.UserId == userId.Value);
            }

            if (activeOnly) {
                var nowUtc = DateTime.UtcNow;
                query = query.Where(b => b.Status == BookingStatus.Active && b.EndTime >= nowUtc);
            }

            return await query.OrderBy(b => b.StartTime).ToListAsync();
        }

        public async Task<Booking> CreateBookingAsync(
            int userId,
            BookingKind type,
            int? gameId,
            int branchId,
            DateTime startTime,
            DateTime endTime,
            string? tableInfo,
            string? comment) {

            var user = await Users.FindAsync(userId)
                ?? throw new InvalidOperationException("Пользователь не найден. Войдите в систему заново.");

            if (!BranchDirectory.Exists(branchId)) {
                throw new InvalidOperationException("Филиал не найден.");
            }

            var startUtc = ToUtc(startTime);
            var endUtc = ToUtc(endTime);

            if (endUtc <= startUtc) {
                throw new InvalidOperationException("Время окончания должно быть позже времени начала.");
            }

            if (startUtc < DateTime.UtcNow.AddMinutes(-5)) {
                throw new InvalidOperationException("Нельзя забронировать время в прошлом.");
            }

            Game? game = null;

            if (type == BookingKind.Game) {
                if (!gameId.HasValue) {
                    throw new InvalidOperationException("Выберите игру для бронирования.");
                }

                game = await Games.FindAsync(gameId.Value)
                    ?? throw new InvalidOperationException("Игра не найдена.");

                if (!game.AvailableGlobal) {
                    throw new InvalidOperationException("Эта игра скрыта из каталога сети.");
                }

                if (game.Status == GameStatus.Maintenance) {
                    throw new InvalidOperationException("Игра находится в ремонте и недоступна для брони.");
                }

                if (game.BranchId.HasValue && game.BranchId.Value != branchId) {
                    throw new InvalidOperationException("Выбранная копия находится в другом филиале.");
                }

                var hasGameConflict = await Bookings.AnyAsync(b =>
                    b.BookingType == BookingKind.Game &&
                    b.GameId == game.Id &&
                    b.Status == BookingStatus.Active &&
                    b.StartTime < endUtc &&
                    b.EndTime > startUtc);

                if (hasGameConflict) {
                    throw new InvalidOperationException("Эта игра уже забронирована на выбранное время.");
                }
            } else if (string.IsNullOrWhiteSpace(tableInfo)) {
                throw new InvalidOperationException("Укажите номер стола или место для бронирования.");
            }

            var booking = new Booking {
                UserId = userId,
                GameId = game?.Id,
                BranchId = branchId,
                BookingType = type,
                Status = BookingStatus.Active,
                StartTime = startUtc,
                EndTime = endUtc,
                TableInfo = string.IsNullOrWhiteSpace(tableInfo) ? null : tableInfo.Trim(),
                Comment = string.IsNullOrWhiteSpace(comment) ? null : comment.Trim(),
                CreatedAt = DateTime.UtcNow,
                Amount = game?.Price ?? 0m,
                IsPaid = false
            };

            Bookings.Add(booking);
            await SaveChangesAsync();
            return booking;
        }

        public async Task<bool> CancelBookingAsync(int bookingId, int userId) {
            var booking = await Bookings.FindAsync(bookingId);
            if (booking == null || booking.UserId != userId || booking.Status != BookingStatus.Active) {
                return false;
            }

            booking.Status = BookingStatus.Cancelled;
            await SaveChangesAsync();
            return true;
        }

        public async Task<bool> CompleteBookingAsync(int bookingId) {
            var booking = await Bookings.FindAsync(bookingId);
            if (booking == null || booking.Status != BookingStatus.Active) {
                return false;
            }

            booking.Status = BookingStatus.Completed;
            await SaveChangesAsync();
            return true;
        }

        // Оплата брони игры: посетитель оплачивает свою активную бронь.
        public async Task<Booking> PayBookingAsync(int bookingId, int userId) {
            var booking = await Bookings
                .Include(b => b.Game)
                .FirstOrDefaultAsync(b => b.Id == bookingId);

            if (booking == null || booking.UserId != userId) {
                throw new InvalidOperationException("Бронь не найдена.");
            }

            if (booking.Status != BookingStatus.Active) {
                throw new InvalidOperationException("Оплатить можно только активную бронь.");
            }

            if (booking.BookingType != BookingKind.Game) {
                throw new InvalidOperationException("Онлайн-оплата доступна только для брони игры.");
            }

            if (booking.IsPaid) {
                throw new InvalidOperationException("Бронь уже оплачена.");
            }

            if (booking.Amount <= 0) {
                booking.Amount = booking.Game?.Price ?? 0m;
            }

            if (booking.Amount <= 0) {
                throw new InvalidOperationException("Для этой игры не указана стоимость.");
            }

            booking.IsPaid = true;
            booking.PaidAt = DateTime.UtcNow;
            await SaveChangesAsync();
            return booking;
        }

        #endregion

        #region Методы Игромастера (Мероприятия и Экспертиза)

        // Создать игротеку/турнир с проверкой Бизнес-правила
        public async Task<Event> CreateEventAsync(int creatorId, int gameId, string title, DateTime eventTime, int branchId) {
            var user = await Users.FindAsync(creatorId);
            if (user == null || !user.HasRole(UserRole.GameMaster)) {
                throw new InvalidOperationException("Только зарегистрированный Игромастер может создавать события.");
            }

            // БИЗНЕС-ПРАВИЛО ТЗ: Игромастер может создавать мероприятия только в том филиале, к которому он привязан
            if (user.BranchId != branchId) {
                throw new InvalidOperationException("Вы не можете создавать мероприятия в чужом филиале.");
            }

            // PostgreSQL хранит EventTime как timestamptz, поэтому приводим время к UTC.
            var eventTimeUtc = ToUtc(eventTime);

            var newEvent = new Event {
                Title = title,
                CreatorId = creatorId,
                GameId = gameId,
                EventTime = eventTimeUtc,
                BranchId = branchId
            };

            await Events.AddAsync(newEvent);
            await SaveChangesAsync();
            return newEvent;
        }

        // Расписание мероприятий (можно отфильтровать по филиалу)
        public async Task<List<Event>> GetEventsAsync(int? branchId = null) {
            var query = Events
                .AsNoTracking()
                .Include(e => e.Game)
                .Include(e => e.Creator)
                .AsQueryable();

            if (branchId.HasValue) {
                query = query.Where(e => e.BranchId == branchId.Value);
            }

            return await query.OrderBy(e => e.EventTime).ToListAsync();
        }

        // Удалить мероприятие может только его создатель
        public async Task<bool> DeleteEventAsync(int eventId, int creatorId) {
            var item = await Events.FindAsync(eventId);
            if (item == null || item.CreatorId != creatorId) return false;

            Events.Remove(item);
            await SaveChangesAsync();
            return true;
        }

        // Список игр, в которых игромастер является экспертом.
        // Экспертиза ведётся по названию игры, а не по конкретной копии:
        // копии одного названия из разных филиалов не дублируются.
        public async Task<List<Game>> GetExpertiseAsync(int masterId) {
            var user = await Users
                .AsNoTracking()
                .Include(u => u.MasteredGames)
                .FirstOrDefaultAsync(u => u.Id == masterId);

            if (user == null) return new List<Game>();

            return user.MasteredGames
                .GroupBy(g => g.Title.Trim(), StringComparer.OrdinalIgnoreCase)
                .Select(group => group.OrderBy(g => g.Id).First())
                .OrderBy(g => g.Title)
                .ToList();
        }

        // Добавить игру в список экспертизы игромастера.
        // Возвращает false, если игра с таким названием уже есть в экспертизе.
        public async Task<bool> AddExpertiseAsync(int masterId, int gameId) {
            var user = await Users.Include(u => u.MasteredGames).FirstOrDefaultAsync(u => u.Id == masterId);
            var game = await Games.FindAsync(gameId);
            if (user == null || game == null) {
                throw new InvalidOperationException("Игромастер или игра не найдены.");
            }

            if (user.MasteredGames.Any(g => string.Equals(g.Title.Trim(), game.Title.Trim(), StringComparison.OrdinalIgnoreCase))) {
                return false;
            }

            user.AddExpertGame(game); // метод сам проверяет роль GameMaster
            await SaveChangesAsync();
            return true;
        }

        // Убрать игру из списка экспертизы: удаляются все записи этого названия,
        // чтобы экспертиза оставалась единой для всей сети.
        public async Task<bool> RemoveExpertiseAsync(int masterId, int gameId) {
            var user = await Users.Include(u => u.MasteredGames).FirstOrDefaultAsync(u => u.Id == masterId);
            if (user == null) return false;

            var game = await Games.FindAsync(gameId);
            var title = game?.Title ?? user.MasteredGames.FirstOrDefault(g => g.Id == gameId)?.Title;

            var matches = title == null
                ? user.MasteredGames.Where(g => g.Id == gameId).ToList()
                : user.MasteredGames
                    .Where(g => string.Equals(g.Title.Trim(), title.Trim(), StringComparison.OrdinalIgnoreCase))
                    .ToList();

            if (matches.Count == 0) return false;

            foreach (var item in matches) {
                user.RemoveExpertGame(item);
            }

            await SaveChangesAsync();
            return true;
        }
        #endregion

        #region Методы Менеджера Сети (Аналитика и Управление)

        // Изменение глобальной доступности игры для всех филиалов
        public async Task ToggleGlobalAvailabilityAsync(int gameId, bool isAvailable) {
            var game = await Games.FindAsync(gameId);
            if (game != null) {
                game.AvailableGlobal = isAvailable;
                await SaveChangesAsync();
            }
        }

        // Получение базовой статистики популярности для дашборда менеджера
        public async Task<List<GamePopularityDto>> GetGamesPopularitySnapshotAsync() {
            var games = await Games
                .AsNoTracking()
                .Select(g => new {
                    g.Title,
                    g.Status,
                    g.Condition,
                    g.AvailableGlobal
                })
                .ToListAsync();

            return games.Select(g => new GamePopularityDto {
                GameTitle = g.Title,
                StatusText = g.Status.ToRussian(),
                ConditionText = g.Condition.ToRussian(),
                IsAvailableGlobally = g.AvailableGlobal
            }).ToList();
        }

        // Сводная статистика по всем филиалам
        public async Task<List<BranchStatsDto>> GetBranchStatsAsync() {
            var nowUtc = DateTime.UtcNow;

            var games = await Games.AsNoTracking().ToListAsync();
            var bookings = await Bookings
                .AsNoTracking()
                .Where(b => b.Status == BookingStatus.Active && b.EndTime >= nowUtc)
                .GroupBy(b => b.BranchId)
                .Select(g => new { BranchId = g.Key, Count = g.Count() })
                .ToListAsync();
            var events = await Events
                .AsNoTracking()
                .Where(e => e.EventTime >= nowUtc)
                .GroupBy(e => e.BranchId)
                .Select(g => new { BranchId = g.Key, Count = g.Count() })
                .ToListAsync();

            return BranchDirectory.All.Select(branch => new BranchStatsDto(
                branch.Id,
                branch.Name,
                games.Count(g => g.BranchId == branch.Id),
                games.Count(g => g.BranchId == branch.Id && g.Status == GameStatus.Available),
                games.Count(g => g.BranchId == branch.Id && g.Status == GameStatus.Loaned),
                games.Count(g => g.BranchId == branch.Id && g.Status == GameStatus.Maintenance),
                bookings.FirstOrDefault(b => b.BranchId == branch.Id)?.Count ?? 0,
                events.FirstOrDefault(e => e.BranchId == branch.Id)?.Count ?? 0
            )).ToList();
        }

        public Task<int> GetActiveBookingsCountAsync() =>
            Bookings.CountAsync(b => b.Status == BookingStatus.Active);

        public Task<int> GetPlannedRequestsCountAsync() =>
            InventoryRequests.CountAsync(r => r.Status == InventoryRequestStatus.Planned);

        public Task<List<InventoryRequest>> GetInventoryRequestsAsync() =>
            InventoryRequests
                .AsNoTracking()
                .Include(r => r.Game)
                .OrderByDescending(r => r.CreatedAt)
                .ToListAsync();

        // Запланировать закупку новых копий
        public async Task<InventoryRequest> CreatePurchaseRequestAsync(
            string title,
            int branchId,
            int quantity,
            decimal amount,
            string? notes) {

            if (string.IsNullOrWhiteSpace(title)) {
                throw new InvalidOperationException("Укажите название игры для закупки.");
            }

            if (!BranchDirectory.Exists(branchId)) {
                throw new InvalidOperationException("Филиал не найден.");
            }

            if (quantity < 1) {
                throw new InvalidOperationException("Количество копий должно быть не меньше 1.");
            }

            var request = new InventoryRequest {
                RequestType = InventoryRequestType.Purchase,
                Status = InventoryRequestStatus.Planned,
                Title = title.Trim(),
                ToBranchId = branchId,
                Quantity = quantity,
                Amount = amount < 0 ? 0 : amount,
                Notes = string.IsNullOrWhiteSpace(notes) ? null : notes.Trim(),
                CreatedAt = DateTime.UtcNow
            };

            InventoryRequests.Add(request);
            await SaveChangesAsync();
            return request;
        }

        // Подтвердить закупку: создать физические копии в выбранном филиале
        public async Task<bool> CompletePurchaseRequestAsync(int requestId) {
            var request = await InventoryRequests.FindAsync(requestId);
            if (request == null || request.RequestType != InventoryRequestType.Purchase || request.Status != InventoryRequestStatus.Planned) {
                return false;
            }

            var branchId = request.ToBranchId ?? 1;
            var pricePerCopy = request.Quantity > 0 ? request.Amount / request.Quantity : request.Amount;

            for (var i = 0; i < request.Quantity; i++) {
                Games.Add(new Game {
                    Title = request.Title,
                    BranchId = branchId,
                    Status = GameStatus.Available,
                    Condition = GameCondition.Excellent,
                    Price = pricePerCopy,
                    AvailableGlobal = true
                });
            }

            request.Status = InventoryRequestStatus.Completed;
            await SaveChangesAsync();
            return true;
        }

        public async Task<bool> CancelRequestAsync(int requestId) {
            var request = await InventoryRequests.FindAsync(requestId);
            if (request == null || request.Status != InventoryRequestStatus.Planned) {
                return false;
            }

            request.Status = InventoryRequestStatus.Cancelled;
            await SaveChangesAsync();
            return true;
        }

        // Переместить физическую копию в другой филиал
        public async Task<bool> TransferGameAsync(int gameId, int toBranchId, string? notes) {
            if (!BranchDirectory.Exists(toBranchId)) return false;

            var game = await Games.FindAsync(gameId);
            if (game == null || game.Status == GameStatus.Loaned) return false;
            if (game.BranchId == toBranchId) return false;

            var fromBranchId = game.BranchId;
            game.BranchId = toBranchId;

            InventoryRequests.Add(new InventoryRequest {
                RequestType = InventoryRequestType.Transfer,
                Status = InventoryRequestStatus.Completed,
                GameId = game.Id,
                Title = game.Title,
                FromBranchId = fromBranchId,
                ToBranchId = toBranchId,
                Quantity = 1,
                Amount = 0,
                Notes = string.IsNullOrWhiteSpace(notes)
                    ? $"Перемещение из «{BranchDirectory.GetName(fromBranchId)}»"
                    : notes.Trim(),
                CreatedAt = DateTime.UtcNow
            });

            await SaveChangesAsync();
            return true;
        }
        #endregion

        #region Методы техподдержки и контактов игромастеров

        // Список игромастеров с контактами для страницы посетителя.
        public async Task<List<User>> GetGameMastersAsync() {
            var users = await Users.AsNoTracking().OrderBy(u => u.Name).ToListAsync();
            // Роли хранятся в jsonb, поэтому фильтруем в памяти: список пользователей небольшой.
            return users.Where(u => u.HasRole(UserRole.GameMaster)).ToList();
        }

        // Создать обращение в техподдержку от имени посетителя.
        public async Task<SupportRequest> CreateSupportRequestAsync(int userId, string subject, string message) {
            var user = await Users.FindAsync(userId)
                ?? throw new InvalidOperationException("Пользователь не найден.");

            var request = new SupportRequest {
                UserId = user.Id,
                UserName = user.Name,
                Subject = subject.Trim(),
                Message = message.Trim(),
                Status = SupportRequestStatus.New,
                CreatedAt = DateTime.UtcNow
            };

            SupportRequests.Add(request);
            await SaveChangesAsync();
            return request;
        }

        // Обращения: свои — для посетителя, все — для менеджера сети.
        public async Task<List<SupportRequest>> GetSupportRequestsAsync(int? userId = null, bool activeOnly = false) {
            var query = SupportRequests.AsNoTracking().AsQueryable();

            if (userId.HasValue) {
                query = query.Where(r => r.UserId == userId.Value);
            }

            if (activeOnly) {
                query = query.Where(r => r.Status != SupportRequestStatus.Resolved);
            }

            return await query.OrderByDescending(r => r.CreatedAt).ToListAsync();
        }

        // Ответ техподдержки: обращение переводится в статус «Решено».
        public async Task<bool> AnswerSupportRequestAsync(int id, string answer) {
            var request = await SupportRequests.FindAsync(id);
            if (request == null) return false;

            request.Answer = answer.Trim();
            request.Status = SupportRequestStatus.Resolved;
            request.AnsweredAt = DateTime.UtcNow;
            await SaveChangesAsync();
            return true;
        }
        #endregion

        #region Методы сообщений о мероприятиях

        // Потенциальные участники: посетители сети (при желании — одного филиала).
        public async Task<List<User>> GetEventParticipantsAsync(int? branchId = null) {
            var users = await Users.AsNoTracking().OrderBy(u => u.Name).ToListAsync();

            return users
                .Where(u => u.HasRole(UserRole.Visitor))
                .Where(u => !branchId.HasValue || u.BranchId == branchId.Value)
                .ToList();
        }

        // Игромастер отправляет участнику сообщение о своём мероприятии.
        public async Task<EventMessage> SendEventMessageAsync(
            int eventId, int senderId, int recipientId, string text) {

            var ev = await Events
                .Include(e => e.Creator)
                .FirstOrDefaultAsync(e => e.Id == eventId)
                ?? throw new InvalidOperationException("Мероприятие не найдено.");

            if (ev.CreatorId != senderId) {
                throw new InvalidOperationException("Сообщение может отправить только автор мероприятия.");
            }

            var recipient = await Users.FindAsync(recipientId)
                ?? throw new InvalidOperationException("Участник не найден.");

            if (!recipient.HasRole(UserRole.Visitor)) {
                throw new InvalidOperationException("Выбранный пользователь не является посетителем.");
            }

            var message = new EventMessage {
                EventId = ev.Id,
                Event = ev,
                SenderId = ev.CreatorId,
                Sender = ev.Creator,
                RecipientId = recipient.Id,
                Recipient = recipient,
                Text = text.Trim(),
                CreatedAt = DateTime.UtcNow
            };

            EventMessages.Add(message);
            await SaveChangesAsync();
            return message;
        }

        // Сообщения о мероприятиях, адресованные посетителю.
        public async Task<List<EventMessage>> GetEventMessagesForUserAsync(int userId) {
            return await EventMessages
                .AsNoTracking()
                .Include(m => m.Event)
                .Include(m => m.Sender)
                .Include(m => m.Recipient)
                .Where(m => m.RecipientId == userId)
                .OrderByDescending(m => m.CreatedAt)
                .ToListAsync();
        }
        #endregion

        private static DateTime ToUtc(DateTime value) {
            return value.Kind switch {
                DateTimeKind.Utc => value,
                DateTimeKind.Local => value.ToUniversalTime(),
                _ => DateTime.SpecifyKind(value, DateTimeKind.Local).ToUniversalTime()
            };
        }
    }

    // Вспомогательный DTO класс для аналитики менеджера
    public class GamePopularityDto {
        public string GameTitle { get; set; } = string.Empty;
        public string StatusText { get; set; } = string.Empty;
        public string ConditionText { get; set; } = string.Empty;
        public bool IsAvailableGlobally { get; set; }
    }
}
