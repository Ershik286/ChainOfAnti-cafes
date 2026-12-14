using AntiCafe.ORM.Class;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace AntiCafe.ORM.Data {
    /// <summary>
    /// Создаёт схему базы данных и наполняет её демонстрационными данными.
    /// В проекте нет миграций, поэтому используется EnsureCreated + идемпотентное
    /// обновление схемы для уже существующей базы.
    /// </summary>
    public static class DbInitializer {
        private sealed record GameSeed(
            string Genre,
            int MinPlayers,
            int MaxPlayers,
            int DurationMinutes,
            string Description,
            string Rules,
            decimal Price,
            GameCondition Condition = GameCondition.Good);

        private static readonly Dictionary<string, GameSeed> DemoMetadata = new() {
            ["Колонизаторы (Catan)"] = new(
                "Стратегия", 3, 4, 90,
                "Культовая экономическая стратегия: исследуйте остров, добывайте ресурсы и заключайте сделки.",
                "1. Соберите 10 победных очков. 2. За поселение — 1 очко, за город — 2. 3. Ресурсы добываются броском кубиков. " +
                "4. Обменивайтесь ресурсами с другими игроками и портом. 5. Следите за разбойником: он блокирует добычу.",
                3500),
            ["Каркассон"] = new(
                "Семейная", 2, 5, 45,
                "Классика с механикой тайлоукладывания: строите средневековые дороги, города и монастыри.",
                "1. Выкладывайте тайлы так, чтобы они совпадали по типу местности. 2. Ставьте подданных на дороги, города, " +
                "монастыри или поля. 3. За завершённые объекты начисляются очки. 4. Побеждает игрок с наибольшим числом очков.",
                2500),
            ["Мафия"] = new(
                "Психологическая", 6, 15, 45,
                "Ролевая игра на социальную дедукцию: мирные жители вычисляют мафию, мафия устраняет горожан.",
                "1. Ведущий раздаёт роли. 2. Ночью мафия выбирает жертву, комиссар проверяет игрока. 3. Днём город обсуждает " +
                "и голосует за исключение подозреваемого. 4. Мирные побеждают, если устранят всю мафию; мафия — если сравняется по числу.",
                1500),
            ["Билет на поезд (Ticket to Ride)"] = new(
                "Стратегия", 2, 5, 60,
                "Собирайте маршруты по карте и соединяйте города, выполняя свои билеты назначения.",
                "1. Набирайте карты вагонов и билеты. 2. Захватывайте перегоны, выкладывая карты нужного цвета. " +
                "3. За завершённые билеты получаете очки, за невыполненные — штраф. 4. Побеждает игрок с максимальным счётом.",
                4000),
            ["Codenames"] = new(
                "Ассоциативная", 2, 8, 30,
                "Командная игра на ассоциации: капитаны подсказывают слова одним словом и числом.",
                "1. Разделитесь на две команды. 2. Капитан видит расположение агентов и даёт подсказку из одного слова и числа. " +
                "3. Команда называет карточки. 4. Побеждает команда, первой открывшая всех своих агентов. Остерегайтесь убийцы!",
                2000),
            ["Диксит (Dixit)"] = new(
                "Ассоциативная", 3, 6, 30,
                "Красивая игра на воображение: придумывайте ассоциации к сюрреалистичным иллюстрациям.",
                "1. Рассказчик выбирает карту и произносит ассоциацию. 2. Остальные подбирают подходящую карту. " +
                "3. Игроки голосуют за карту рассказчика. 4. Очки начисляются за удачные ассоциации и правильные догадки.",
                2200),
            ["Манчкин"] = new(
                "Юмор", 3, 6, 60,
                "Пародийная ролевая игра: убивайте монстров, собирайте сокровища и мешайте друзьям.",
                "1. Открывайте дверь и сражайтесь с монстром. 2. Усиливайтесь предметами и просите помощи у других игроков. " +
                "3. Получайте уровни и сокровища. 4. Побеждает игрок, первым достигший 10 уровня.",
                1800, GameCondition.Worn),
            ["Имаджинариум"] = new(
                "Ассоциативная", 4, 7, 45,
                "Ассоциативная игра с яркими иллюстрациями для большой компании.",
                "1. Ведущий загадывает ассоциацию к своей карте. 2. Игроки выкладывают похожие карты. " +
                "3. Все голосуют за карту ведущего. 4. Очки получают автор угаданной карты и те, кто правильно проголосовал.",
                2400),
            ["Wingspan"] = new(
                "Стратегия", 1, 5, 70,
                "Стратегия про птиц: привлекайте пернатых в свои заповедники и набирайте очки за карточки и цели.",
                "1. Каждый ход выбирайте одно из трёх действий. 2. Привлекайте птиц в лес, луг или болото. " +
                "3. Выполняйте цели сезона и открывайте новые карты. 4. Побеждает игрок с наибольшим числом очков.",
                4500, GameCondition.Excellent),
            ["Azul"] = new(
                "Абстрактная", 2, 4, 35,
                "Абстрактная игра с красивыми плитками: выкладывайте узоры на доске и следите за запретами соседей.",
                "1. Берите плитки из предложенных рядов. 2. Выкладывайте их по строкам своей доски без повторов цвета. " +
                "3. Заполненные строки приносят очки, лишние плитки дают штраф. 4. Побеждает игрок с наибольшим счётом.",
                4500, GameCondition.Excellent)
        };

        public static async Task InitializeAsync(AppDbContext db) {
            await db.Database.EnsureCreatedAsync();
            await EnsureSchemaAsync(db);

            if (!await db.Users.AnyAsync()) {
                db.Users.AddRange(
                    // Пароль для всех демо-аккаунтов: 1234
                    new User("Гость", "1234", UserRole.Visitor, 1),
                    new User("Администратор", "1234", UserRole.Admin, 1),
                    new User("Игромастер Алекс", "1234", UserRole.GameMaster, 1, "+7 (900) 111-22-33"),
                    new User("Игромастер Мария", "1234", UserRole.GameMaster, 2, "+7 (900) 444-55-66"),
                    new User("Менеджер Сети", "1234", UserRole.Manager)
                );
            }

            if (!await db.Games.AnyAsync()) {
                db.Games.AddRange(
                    new Game { Title = "Колонизаторы (Catan)", BranchId = 1 },
                    new Game { Title = "Каркассон", BranchId = 1 },
                    new Game { Title = "Мафия", BranchId = 1 },
                    new Game { Title = "Билет на поезд (Ticket to Ride)", BranchId = 1 },
                    new Game { Title = "Codenames", BranchId = 1 },
                    new Game { Title = "Диксит (Dixit)", BranchId = 1 },
                    new Game { Title = "Манчкин", BranchId = 1, Status = GameStatus.Maintenance },
                    new Game { Title = "Имаджинариум", BranchId = 1, Status = GameStatus.Loaned, CurrentLoanInfo = "Стол №3, Алексей" }
                );
            }

            await db.SaveChangesAsync();

            await ApplyDemoMetadataAsync(db);
            await EnsureSecondBranchDemoGamesAsync(db);
            await db.SaveChangesAsync();

            if (!await db.Events.AnyAsync()) {
                var alex = await db.Users.FirstOrDefaultAsync(u => u.Name == "Игромастер Алекс");
                var catan = await db.Games.FirstOrDefaultAsync(g => g.Title.StartsWith("Колонизаторы"));

                if (alex != null && catan != null) {
                    db.Events.Add(new Event {
                        Title = "Вечер настольных игр: учимся играть в Catan",
                        CreatorId = alex.Id,
                        GameId = catan.Id,
                        BranchId = alex.BranchId ?? 1,
                        EventTime = DateTime.Now.AddDays(3).Date.AddHours(19).ToUniversalTime()
                    });
                    await db.SaveChangesAsync();
                }
            }

            await EnsureDemoBookingAsync(db);
            await EnsureDemoPurchaseRequestAsync(db);
            await EnsureGamemasterContactsAsync(db);
            await EnsureDemoSupportRequestAsync(db);
            await EnsureDemoEventMessageAsync(db);
        }

        /// <summary>
        /// Идемпотентно добавляет в существующую базу колонки и таблицы,
        /// появившиеся вместе с бронированием и управлением филиалами.
        /// </summary>
        private static async Task EnsureSchemaAsync(AppDbContext db) {
            const string sql = """
                ALTER TABLE "Games" ADD COLUMN IF NOT EXISTS "BranchId" integer;
                ALTER TABLE "Games" ADD COLUMN IF NOT EXISTS "Genre" character varying(80) NOT NULL DEFAULT '';
                ALTER TABLE "Games" ADD COLUMN IF NOT EXISTS "MinPlayers" integer NOT NULL DEFAULT 2;
                ALTER TABLE "Games" ADD COLUMN IF NOT EXISTS "MaxPlayers" integer NOT NULL DEFAULT 4;
                ALTER TABLE "Games" ADD COLUMN IF NOT EXISTS "DurationMinutes" integer NOT NULL DEFAULT 60;
                ALTER TABLE "Games" ADD COLUMN IF NOT EXISTS "Description" text NOT NULL DEFAULT '';
                ALTER TABLE "Games" ADD COLUMN IF NOT EXISTS "Rules" text NOT NULL DEFAULT '';
                ALTER TABLE "Games" ADD COLUMN IF NOT EXISTS "Condition" text NOT NULL DEFAULT 'Good';
                ALTER TABLE "Games" ADD COLUMN IF NOT EXISTS "Price" numeric(12,2) NOT NULL DEFAULT 0;

                UPDATE "Games" SET "BranchId" = 1 WHERE "BranchId" IS NULL;

                CREATE TABLE IF NOT EXISTS "Bookings" (
                    "Id" integer GENERATED BY DEFAULT AS IDENTITY,
                    "UserId" integer NOT NULL,
                    "GameId" integer NULL,
                    "BranchId" integer NOT NULL,
                    "BookingType" text NOT NULL,
                    "Status" text NOT NULL,
                    "StartTime" timestamp with time zone NOT NULL,
                    "EndTime" timestamp with time zone NOT NULL,
                    "TableInfo" character varying(120) NULL,
                    "Comment" character varying(500) NULL,
                    "CreatedAt" timestamp with time zone NOT NULL,
                    CONSTRAINT "PK_Bookings" PRIMARY KEY ("Id")
                );

                CREATE INDEX IF NOT EXISTS "IX_Bookings_UserId" ON "Bookings" ("UserId");
                CREATE INDEX IF NOT EXISTS "IX_Bookings_GameId" ON "Bookings" ("GameId");
                CREATE INDEX IF NOT EXISTS "IX_Bookings_BranchId" ON "Bookings" ("BranchId");

                -- Оплата брони игры.
                ALTER TABLE "Bookings" ADD COLUMN IF NOT EXISTS "Amount" numeric(12,2) NOT NULL DEFAULT 0;
                ALTER TABLE "Bookings" ADD COLUMN IF NOT EXISTS "IsPaid" boolean NOT NULL DEFAULT false;
                ALTER TABLE "Bookings" ADD COLUMN IF NOT EXISTS "PaidAt" timestamp with time zone NULL;

                -- Демо-брони получают стоимость из цены игры.
                UPDATE "Bookings" b
                SET "Amount" = g."Price"
                FROM "Games" g
                WHERE b."GameId" = g."Id" AND b."Amount" = 0 AND b."BookingType" = 'Game';

                CREATE TABLE IF NOT EXISTS "InventoryRequests" (
                    "Id" integer GENERATED BY DEFAULT AS IDENTITY,
                    "RequestType" text NOT NULL,
                    "Status" text NOT NULL,
                    "GameId" integer NULL,
                    "Title" character varying(150) NOT NULL DEFAULT '',
                    "FromBranchId" integer NULL,
                    "ToBranchId" integer NULL,
                    "Quantity" integer NOT NULL DEFAULT 1,
                    "Amount" numeric(12,2) NOT NULL DEFAULT 0,
                    "Notes" character varying(500) NULL,
                    "CreatedAt" timestamp with time zone NOT NULL,
                    CONSTRAINT "PK_InventoryRequests" PRIMARY KEY ("Id")
                );

                CREATE INDEX IF NOT EXISTS "IX_InventoryRequests_GameId" ON "InventoryRequests" ("GameId");

                -- Роли пользователя хранятся массивом: один человек может совмещать несколько ролей.
                ALTER TABLE "Users" ADD COLUMN IF NOT EXISTS "Roles" jsonb NOT NULL DEFAULT '["Visitor"]'::jsonb;

                -- Контактный телефон игромастера для страницы посетителя.
                ALTER TABLE "Users" ADD COLUMN IF NOT EXISTS "Phone" character varying(30) NULL;

                CREATE TABLE IF NOT EXISTS "SupportRequests" (
                    "Id" integer GENERATED BY DEFAULT AS IDENTITY,
                    "UserId" integer NULL,
                    "UserName" character varying(100) NOT NULL DEFAULT '',
                    "Subject" character varying(200) NOT NULL DEFAULT '',
                    "Message" character varying(2000) NOT NULL DEFAULT '',
                    "Status" text NOT NULL DEFAULT 'New',
                    "Answer" character varying(2000) NULL,
                    "CreatedAt" timestamp with time zone NOT NULL,
                    "AnsweredAt" timestamp with time zone NULL,
                    CONSTRAINT "PK_SupportRequests" PRIMARY KEY ("Id")
                );

                CREATE INDEX IF NOT EXISTS "IX_SupportRequests_UserId" ON "SupportRequests" ("UserId");

                -- Сообщения игромастеров участникам о мероприятиях.
                CREATE TABLE IF NOT EXISTS "EventMessages" (
                    "Id" integer GENERATED BY DEFAULT AS IDENTITY,
                    "EventId" integer NOT NULL,
                    "SenderId" integer NOT NULL,
                    "RecipientId" integer NOT NULL,
                    "Text" character varying(1000) NOT NULL DEFAULT '',
                    "CreatedAt" timestamp with time zone NOT NULL,
                    CONSTRAINT "PK_EventMessages" PRIMARY KEY ("Id")
                );

                CREATE INDEX IF NOT EXISTS "IX_EventMessages_EventId" ON "EventMessages" ("EventId");
                CREATE INDEX IF NOT EXISTS "IX_EventMessages_RecipientId" ON "EventMessages" ("RecipientId");
                """;

            await db.Database.ExecuteSqlRawAsync(sql);

            // Переносим значения старой одиночной колонки Role в массив Roles (однократно).
            var hasLegacyRoleColumn = await db.Database.SqlQueryRaw<int>(
                """
                SELECT COUNT(*)::int AS "Value"
                FROM information_schema.columns
                WHERE table_schema = 'public'
                  AND table_name = 'Users'
                  AND column_name = 'Role'
                """).SingleAsync() > 0;

            if (hasLegacyRoleColumn) {
                await db.Database.ExecuteSqlRawAsync(
                    """
                    UPDATE "Users"
                    SET "Roles" = jsonb_build_array("Role")
                    WHERE "Roles" = '["Visitor"]'::jsonb
                      AND "Role" IS NOT NULL
                      AND "Role" <> 'Visitor';

                    ALTER TABLE "Users" DROP COLUMN "Role";
                    """);
            }
        }

        private static async Task ApplyDemoMetadataAsync(AppDbContext db) {
            var games = await db.Games.ToListAsync();

            foreach (var game in games) {
                game.BranchId ??= 1;

                if (!string.IsNullOrWhiteSpace(game.Description)) {
                    continue;
                }

                if (!DemoMetadata.TryGetValue(game.Title, out var seed)) {
                    continue;
                }

                game.Genre = seed.Genre;
                game.MinPlayers = seed.MinPlayers;
                game.MaxPlayers = seed.MaxPlayers;
                game.DurationMinutes = seed.DurationMinutes;
                game.Description = seed.Description;
                game.Rules = seed.Rules;
                game.Price = seed.Price;

                if (game.Condition == GameCondition.Good) {
                    game.Condition = seed.Condition;
                }
            }
        }

        private static async Task EnsureSecondBranchDemoGamesAsync(AppDbContext db) {
            if (await db.Games.AnyAsync(g => g.BranchId == 2)) {
                return;
            }

            foreach (var title in new[] { "Каркассон", "Codenames", "Билет на поезд (Ticket to Ride)" }) {
                if (!DemoMetadata.TryGetValue(title, out var seed)) continue;

                db.Games.Add(new Game {
                    Title = title,
                    BranchId = 2,
                    Genre = seed.Genre,
                    MinPlayers = seed.MinPlayers,
                    MaxPlayers = seed.MaxPlayers,
                    DurationMinutes = seed.DurationMinutes,
                    Description = seed.Description,
                    Rules = seed.Rules,
                    Price = seed.Price,
                    Condition = GameCondition.Good,
                    Status = GameStatus.Available
                });
            }
        }

        private static async Task EnsureDemoBookingAsync(AppDbContext db) {
            if (await db.Bookings.AnyAsync()) {
                return;
            }

            var visitor = await db.Users.FirstOrDefaultAsync(u => u.Name == "Гость");
            var game = await db.Games.FirstOrDefaultAsync(g => g.Title.StartsWith("Колонизаторы"));

            if (visitor == null || game == null) {
                return;
            }

            var start = DateTime.Now.Date.AddDays(1).AddHours(18);
            var end = start.AddHours(2);

            db.Bookings.Add(new Booking {
                UserId = visitor.Id,
                GameId = game.Id,
                BranchId = game.BranchId ?? 1,
                BookingType = BookingKind.Game,
                Status = BookingStatus.Active,
                StartTime = start.ToUniversalTime(),
                EndTime = end.ToUniversalTime(),
                TableInfo = "Стол №2",
                Comment = "Демонстрационная бронь гостя",
                CreatedAt = DateTime.UtcNow,
                Amount = game.Price,
                IsPaid = false
            });

            await db.SaveChangesAsync();
        }

        private static async Task EnsureDemoPurchaseRequestAsync(AppDbContext db) {
            if (await db.InventoryRequests.AnyAsync()) {
                return;
            }

            db.InventoryRequests.Add(new InventoryRequest {
                RequestType = InventoryRequestType.Purchase,
                Status = InventoryRequestStatus.Planned,
                Title = "Wingspan",
                ToBranchId = 2,
                // Одна копия: закупка двух одинаковых игр в один филиал создавала дубли в каталоге.
                Quantity = 1,
                Amount = 4500,
                Notes = "Планируется закупка в филиал на Ленина",
                CreatedAt = DateTime.UtcNow
            });

            await db.SaveChangesAsync();
        }

        /// <summary>Заполняет телефоны демонстрационных игромастеров в уже существующей базе.</summary>
        private static async Task EnsureGamemasterContactsAsync(AppDbContext db) {
            var demoPhones = new Dictionary<string, string> {
                ["Игромастер Алекс"] = "+7 (900) 111-22-33",
                ["Игромастер Мария"] = "+7 (900) 444-55-66"
            };

            var users = await db.Users.ToListAsync();
            var changed = false;

            foreach (var user in users.Where(u => u.HasRole(UserRole.GameMaster) && string.IsNullOrWhiteSpace(u.Phone))) {
                if (demoPhones.TryGetValue(user.Name, out var phone)) {
                    user.Phone = phone;
                    changed = true;
                }
            }

            if (changed) {
                await db.SaveChangesAsync();
            }
        }

        /// <summary>Демонстрационное обращение в техподдержку от гостя.</summary>
        private static async Task EnsureDemoSupportRequestAsync(AppDbContext db) {
            if (await db.SupportRequests.AnyAsync()) {
                return;
            }

            var visitor = await db.Users.FirstOrDefaultAsync(u => u.Name == "Гость");
            if (visitor == null) {
                return;
            }

            db.SupportRequests.Add(new SupportRequest {
                UserId = visitor.Id,
                UserName = visitor.Name,
                Subject = "Как перенести бронь на другое время?",
                Message = "Здравствуйте! Подскажите, пожалуйста, можно ли изменить время уже созданной брони игры.",
                Status = SupportRequestStatus.New,
                CreatedAt = DateTime.UtcNow
            });

            await db.SaveChangesAsync();
        }

        /// <summary>Демонстрационное сообщение игромастера участнику о мероприятии.</summary>
        private static async Task EnsureDemoEventMessageAsync(AppDbContext db) {
            if (await db.EventMessages.AnyAsync()) {
                return;
            }

            var alex = await db.Users.FirstOrDefaultAsync(u => u.Name == "Игромастер Алекс");
            var visitor = await db.Users.FirstOrDefaultAsync(u => u.Name == "Гость");
            var ev = await db.Events.OrderBy(e => e.EventTime).FirstOrDefaultAsync();

            if (alex == null || visitor == null || ev == null) {
                return;
            }

            db.EventMessages.Add(new EventMessage {
                EventId = ev.Id,
                SenderId = alex.Id,
                RecipientId = visitor.Id,
                Text = $"Приглашаем вас на «{ev.Title}». Будем рады видеть вас в нашем филиале!",
                CreatedAt = DateTime.UtcNow
            });

            await db.SaveChangesAsync();
        }
    }
}
