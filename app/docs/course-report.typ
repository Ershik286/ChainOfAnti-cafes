#set page(
  paper: "a4",
  margin: (top: 2.5cm, bottom: 2.5cm, left: 3cm, right: 1.5cm),
  numbering: "1",
  number-align: center,
)
#set text(font: ("Times New Roman", "Liberation Serif"), size: 12pt, lang: "ru")
#set par(justify: true, first-line-indent: 0.75cm, spacing: 0.6em)
#set heading(numbering: "1.1")
#set raw(size: 9pt)
#show figure.where(kind: "listing"): set block(breakable: true)
#show figure.where(kind: "table"): set block(breakable: true)

// Титульный лист
#align(center)[
  #text(size: 16pt, weight: "bold")[ФЕДЕРАЛЬНОЕ ГОСУДАРСТВЕННОЕ АВТОНОМНОЕ ОБРАЗОВАТЕЛЬНОЕ УЧРЕЖДЕНИЕ]

  #v(0.4em)

  #text(size: 14pt)[Московский государственный университет имени М. В. Ломоносова]

  #v(2em)

  #text(size: 24pt, weight: "bold")[КУРСОВАЯ РАБОТА]

  #v(1em)

  #text(size: 16pt)[на тему:]

  #text(size: 18pt, weight: "bold")[«Система управления игротекой антикафе»]

  #v(2em)
]

#align(right)[
  Выполнил: студент группы \([группа]\)^[Ф. И. О.]

  Проверил: \([должность, Ф. И. О.]\)
]

#v(1fr)

#align(center)[Москва, 2026]

#pagebreak()

#outline(title: [Оглавление], depth: 2)

#pagebreak()

= Постановка задачи

Объектом разработки является система управления игротекой сети антикафе.
Система автоматизирует учёт настольных игр, бронирование игр и столов,
выдачу и возврат игровых копий, планирование мероприятий, а также управление
ассортиментом и перемещением игр между филиалами.

Основная цель работы — спроектировать и реализовать веб-приложение, в котором
пользователь обладает одним или несколькими ролями: `Visitor`, `Admin`,
`GameMaster`, `Manager`. После входа в систему роль пользователя определяется
серверной частью, а стартовая страница выбирается по приоритету роли.
В интерфейсе доступны разделы всех ролей пользователя.

Приложение построено по архитектуре «клиент — сервер»:

- серверная часть — ASP.NET Core Web API, EF Core и PostgreSQL;
- клиентская часть — HTML, CSS, JavaScript;
- вводимые данные проверяются как на клиенте, так и в бизнес-логике сервера;
- статические файлы фронтенда отдаёт тот же ASP.NET Core-процесс.

= Архитектура приложения

Конфигурация сервера задаётся в `api/Program.cs`. Ниже приведён фрагмент,
в котором подключаются PostgreSQL, CORS, контроллеры и Swagger.

#figure(
  ```csharp
  var builder = WebApplication.CreateBuilder(new WebApplicationOptions {
      Args = args,
      WebRootPath = frontendPath
  });

  // 1. Подключаем контекст базы данных PostgreSQL.
  // Строка подключения берётся из appsettings.json (блок ConnectionStrings).
  var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
      ?? AppDbContext.connectionString;

  builder.Services.AddDbContext<AppDbContext>(options =>
      options.UseNpgsql(connectionString));

  // 2. Настраиваем CORS: фронтенд может быть открыт как файл (Electron),
  // так и с другого порта, поэтому разрешаем запросы с любого origin.
  builder.Services.AddCors(options => {
      options.AddDefaultPolicy(policy => {
          policy.AllowAnyOrigin()
                .AllowAnyMethod()
                .AllowAnyHeader();
      });
  });

  builder.Services.AddControllers();

  // Настройка Swagger/OpenAPI для тестирования маршрутов
  builder.Services.AddEndpointsApiExplorer();
  builder.Services.AddSwaggerGen();
  ```,
  caption: [Фрагмент конфигурации сервисов (`api/Program.cs`)],
  supplement: [Листинг],
  kind: "listing",
) <lst:program-services>

Конвейер обработки запросов и раздача статики показаны в @lst:program-pipeline.

#figure(
  ```csharp
  // Включаем CORS перед тем, как контроллеры начнут обрабатывать маршруты.
  app.UseCors();

  // Статика фронтенда: /css, /js, /html
  app.UseDefaultFiles();
  app.UseStaticFiles();

  // Без HTTPS-редиректа: фронтенд и API работают по http://localhost:5000.
  app.UseAuthorization();

  app.MapControllers();

  // Корень сайта ведёт в публичный каталог.
  app.MapGet("/", () => Results.Redirect("/html/catalog.html"));

  app.Run();
  ```,
  caption: [Конвейер ASP.NET Core (`api/Program.cs`)],
  supplement: [Листинг],
  kind: "listing",
) <lst:program-pipeline>

= Диаграмма классов

Диаграмма классов описывает модель данных серверной части и связи между
основными сущностями. Источник диаграммы — файл `docs/class-diagram.puml`.
На диаграмме показаны шесть сущностей (`User`, `Game`, `Booking`, `Event`,
`InventoryRequest`, `SupportRequest`), статический справочник `BranchDirectory`,
класс `AppDbContext`, а также перечисления, задающие статусы и типы объектов.

== Основные классы и их атрибуты

#figure(
  table(
    columns: (24%, 76%),
    table.header([Класс], [Основные атрибуты и методы]),
    [`User`], [
      `Id : int`, `Name : string`, `Password : string`, `Roles : List<UserRole>`,
      `BranchId : int?`, `Phone : string?`, `IsActive : bool`, `DateLastActive : DateOnly`;
      методы `HasRole(UserRole)`, `AddExpertGame(Game)`, `RemoveExpertGame(Game)`,
      вычисляемое свойство `PrimaryRole`.
    ],
    [`Game`], [
      `Id : int`, `Title : string`, `Status : GameStatus`, `Condition : GameCondition`,
      `AvailableGlobal : bool`, `CurrentLoanInfo : string?`, `BranchId : int?`,
      `Genre : string`, `MinPlayers : int`, `MaxPlayers : int`,
      `DurationMinutes : int`, `Description : string`, `Rules : string`,
      `Price : decimal`; навигация `Experts : List<User>`.
    ],
    [`Booking`], [
      `Id : int`, `UserId : int`, `GameId : int?`, `BranchId : int`,
      `BookingType : BookingKind`, `Status : BookingStatus`,
      `StartTime : DateTime`, `EndTime : DateTime`, `TableInfo : string?`,
      `Comment : string?`, `CreatedAt : DateTime`.
      Для брони стола `GameId` равен `null`.
    ],
    [`Event`], [
      `Id : int`, `Title : string`, `CreatorId : int`, `GameId : int`,
      `EventTime : DateTime`, `BranchId : int`.
      Мероприятие привязано к создателю, игре и филиалу.
    ],
    [`InventoryRequest`], [
      `Id : int`, `RequestType : InventoryRequestType`,
      `Status : InventoryRequestStatus`, `GameId : int?`, `Title : string`,
      `FromBranchId : int?`, `ToBranchId : int?`, `Quantity : int`,
      `Amount : decimal`, `Notes : string?`, `CreatedAt : DateTime`.
    ],
    [`SupportRequest`], [
      `Id : int`, `UserId : int?`, `UserName : string`, `Subject : string`,
      `Message : string`, `Status : SupportRequestStatus`, `Answer : string?`,
      `CreatedAt : DateTime`, `AnsweredAt : DateTime?`.
      Тема и сообщение ограничены 200 и 2000 символами.
    ],
    [`AppDbContext`], [
      `Games`, `Users`, `Events`, `Bookings`, `InventoryRequests`,
      `SupportRequests` как `DbSet<>`;
      методы бизнес-логики `CheckoutGameAsync`, `ReturnGameAsync`,
      `CreateBookingAsync`, `CreateEventAsync`, `AddExpertiseAsync`,
      `CreatePurchaseRequestAsync`, `CompletePurchaseRequestAsync`,
      `TransferGameAsync`, `GetGameMastersAsync`, `CreateSupportRequestAsync`,
      `AnswerSupportRequestAsync`.
    ],
    [`BranchDirectory`], [
      Статический справочник: `All : IReadOnlyList<BranchInfo>`,
      `GetName(int?) : string`, `Exists(int) : bool`.
      Отдельной таблицы филиалов нет, идентификаторы и названия хранятся в справочнике.
    ],
  ),
  caption: [Основные классы диаграммы],
  supplement: [Таблица],
  kind: "table",
) <tab:classes>

== Перечисления

#figure(
  table(
    columns: (30%, 70%),
    table.header([Перечисление], [Значения]),
    [`UserRole`], [`Visitor`, `Admin`, `GameMaster`, `Manager`],
    [`GameStatus`], [`Available`, `Loaned`, `Maintenance`],
    [`GameCondition`], [`Excellent`, `Good`, `Worn`, `Damaged`],
    [`BookingKind`], [`Game`, `Table`],
    [`BookingStatus`], [`Active`, `Completed`, `Cancelled`],
    [`InventoryRequestType`], [`Purchase`, `Transfer`],
    [`InventoryRequestStatus`], [`Planned`, `Completed`, `Cancelled`],
    [`SupportRequestStatus`], [`New`, `InProgress`, `Resolved`],
  ),
  caption: [Перечисления модели данных],
  supplement: [Таблица],
  kind: "table",
) <tab:enums>

== Связи между классами

#figure(
  table(
    columns: (38%, 62%),
    table.header([Связь], [Пояснение]),
    [`User` 1 — `0..*` `Booking`], [Пользователь бронирует игры и столы.],
    [`User` 1 — `0..*` `Event`], [Пользователь создаёт мероприятия.],
    [`User` 1 — `0..*` `SupportRequest`], [Посетитель создаёт обращения в техподдержку.],
    [`Event` `0..*` — 1 `Game`], [Каждое мероприятие привязано к игре.],
    [`Booking` `0..*` — `0..1` `Game`], [Бронь может быть без игры — бронь стола.],
    [`User` `*` — `*` `Game`], [Связь «эксперт» реализована через `GameMasterExpertises`.],
    [`Game` `0..1` — `0..*` `InventoryRequest`], [Заявки на закупку и перемещение игр.],
    [`AppDbContext` → `BranchDirectory`], [Слой данных использует справочник филиалов.],
  ),
  caption: [Связи диаграммы классов],
  supplement: [Таблица],
  kind: "table",
) <tab:relations>

В модели выделены три группы объектов:

1. *Пользователи и права.* Класс `User` хранит набор ролей и контактный телефон
   (обязателен для игромастера). Роль `Visitor` удаляется из списка, если
   пользователю назначена хотя бы одна рабочая роль.
2. *Инвентарь и бронирование.* Класс `Game` описывает физическую копию игры
   с филиалом, статусом и состоянием. Класс `Booking` хранит бронь игры или стола.
3. *Управление игротекой.* Классы `Event` и `InventoryRequest` описывают
   мероприятия и заявки менеджера сети на закупку или перемещение игр,
   а `SupportRequest` — обращения посетителей в техподдержку.

= Реализация классов модели

== Класс `User`

Класс `User` поддерживает несколько ролей одновременно. В @lst:user показан
набор ролей, нормализация ролей и проверка прав.

#figure(
  ```csharp
  // Пользователь может совмещать несколько ролей: например, быть
  // игромастером, администратором и менеджером одновременно.
  public List<UserRole> Roles { get; set; } = new() { UserRole.Visitor };

  public int? BranchId { get; set; }

  // Контактный телефон. Обязателен для игромастера.
  public string? Phone { get; set; }

  // Чем шире полномочия, тем выше приоритет роли при входе в систему.
  private static readonly UserRole[] PrimaryRoleOrder = {
      UserRole.Manager, UserRole.Admin, UserRole.GameMaster, UserRole.Visitor
  };
  ```,
  caption: [Атрибуты класса `User` (`api/Models/User.cs`)],
  supplement: [Листинг],
  kind: "listing",
) <lst:user>

#figure(
  ```csharp
  /// <summary>Убирает повторы и роль Visitor, если назначена хотя бы одна рабочая роль.</summary>
  public static List<UserRole> NormalizeRoles(IEnumerable<UserRole>? roles) {
      var result = (roles ?? Enumerable.Empty<UserRole>())
          .Distinct()
          .ToList();

      if (result.Count > 1) {
          result.Remove(UserRole.Visitor);
      }

      return result.Count == 0 ? new List<UserRole> { UserRole.Visitor } : result;
  }

  public bool HasRole(UserRole role) => Roles.Contains(role);

  /// <summary>Основная роль для выбора стартовой страницы после входа.</summary>
  public UserRole PrimaryRole => PrimaryRoleOrder.FirstOrDefault(Roles.Contains);
  ```,
  caption: [Работа с ролями пользователя (`api/Models/User.cs`)],
  supplement: [Листинг],
  kind: "listing",
) <lst:user-roles>

== Класс `Game`

Класс `Game` описывает одну физическую копию игры. Название игры может
повторяться в разных филиалах, но внутри одного филиала дубликаты недопустимы.

#figure(
  ```csharp
  public class Game {
      public int Id { get; set; }
      public string Title { get; set; } = string.Empty;
      public GameStatus Status { get; set; } = GameStatus.Available;
      public bool AvailableGlobal { get; set; } = true;
      public string? CurrentLoanInfo { get; set; }

      // Филиал, которому принадлежит физическая копия
      public int? BranchId { get; set; }

      // Описание для каталога и правила игры
      public string Genre { get; set; } = string.Empty;
      public int MinPlayers { get; set; } = 2;
      public int MaxPlayers { get; set; } = 4;
      public int DurationMinutes { get; set; } = 60;
      public string Description { get; set; } = string.Empty;
      public string Rules { get; set; } = string.Empty;

      // Состояние экземпляра и закупочная стоимость
      public GameCondition Condition { get; set; } = GameCondition.Good;
      public decimal Price { get; set; }

      public List<User> Experts { get; set; } = new List<User>();
  }
  ```,
  caption: [Класс `Game` (`api/Models/Game.cs`)],
  supplement: [Листинг],
  kind: "listing",
) <lst:game>

== Классы `Booking`, `Event` и `InventoryRequest`

Класс `Booking` хранит 정보를 о бронировании игры или стола. В @lst:booking
показаны ключевые поля брони.

#figure(
  ```csharp
  /// <summary>Бронирование игры или стола посетителем.</summary>
  public class Booking {
      public int Id { get; set; }

      public int UserId { get; set; }
      public User User { get; set; } = null!;

      public int? GameId { get; set; }
      public Game? Game { get; set; }

      public int BranchId { get; set; }
      public BookingKind BookingType { get; set; } = BookingKind.Game;
      public BookingStatus Status { get; set; } = BookingStatus.Active;

      public DateTime StartTime { get; set; }
      public DateTime EndTime { get; set; }

      public string? TableInfo { get; set; }
      public string? Comment { get; set; }
      public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
  }
  ```,
  caption: [Класс `Booking` (`api/Models/Booking.cs`)],
  supplement: [Листинг],
  kind: "listing",
) <lst:booking>

Класс `Event` хранит мероприятие, созданное игромастером.

#figure(
  ```csharp
  public class Event {
      public int Id { get; set; }
      public string Title { get; set; } = string.Empty;

      public int CreatorId { get; set; }
      public User Creator { get; set; } = null!;

      public int GameId { get; set; }
      public Game Game { get; set; } = null!;

      public DateTime EventTime { get; set; }
      public int BranchId { get; set; } // Филиал, где проходит игра
  }
  ```,
  caption: [Класс `Event` (`api/Models/Event.cs`)],
  supplement: [Листинг],
  kind: "listing",
) <lst:event>

Класс `InventoryRequest` описывает заявку менеджера сети.

#figure(
  ```csharp
  /// <summary>
  /// Заявка менеджера сети: закупка новых копий или перемещение игры между филиалами.
  /// </summary>
  public class InventoryRequest {
      public int Id { get; set; }

      public InventoryRequestType RequestType { get; set; }
      public InventoryRequestStatus Status { get; set; } = InventoryRequestStatus.Planned;

      public int? GameId { get; set; }
      public Game? Game { get; set; }

      public string Title { get; set; } = string.Empty;

      public int? FromBranchId { get; set; }
      public int? ToBranchId { get; set; }

      public int Quantity { get; set; } = 1;
      public decimal Amount { get; set; }
      public string? Notes { get; set; }

      public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
  }
  ```,
  caption: [Класс `InventoryRequest` (`api/Models/InventoryRequest.cs`)],
  supplement: [Листинг],
  kind: "listing",
) <lst:request>

== Справочник филиалов

Отдельной таблицы филиалов в учебном проекте нет. Идентификаторы и названия
филиалов хранятся в статическом справочнике `BranchDirectory`.

#figure(
  ```csharp
  /// <summary>Информация о филиале сети.</summary>
  public sealed record BranchInfo(int Id, string Name);

  /// <summary>
  /// Справочник филиалов сети антикафе.
  /// Отдельной таблицы филиалов в учебном проекте нет, поэтому названия хранятся здесь.
  /// </summary>
  public static class BranchDirectory {
      private static readonly Dictionary<int, string> Names = new() {
          [1] = "Центральный филиал",
          [2] = "Филиал на Ленина"
      };

      public static IReadOnlyList<BranchInfo> All =>
          Names.OrderBy(pair => pair.Key).Select(pair => new BranchInfo(pair.Key, pair.Value)).ToList();

      public static string GetName(int? branchId) {
          return branchId.HasValue && Names.TryGetValue(branchId.Value, out var name)
              ? name
              : "Вся сеть";
      }

      public static bool Exists(int branchId) => Names.ContainsKey(branchId);
  }
  ```,
  caption: [Статический справочник филиалов (`api/Data/BranchDirectory.cs`)],
  supplement: [Листинг],
  kind: "listing",
) <lst:branches>

= Слой данных

Класс `AppDbContext` является центральным классом слоя данных. Он содержит
`DbSet<>` для всех сущностей и настраивает отображение моделей на таблицы
PostgreSQL. В @lst:ef-mapping показана настройка ролей пользователя и связи
многие-со-многим между пользователями и играми экспертизы.

#figure(
  ```csharp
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
  ```,
  caption: [Настройка сущности `User` (`api/Data/AppDbContext.cs`)],
  supplement: [Листинг],
  kind: "listing",
) <lst:ef-mapping>

Бизнес-правила реализованы в методах `AppDbContext`. Например, при создании
брони проверяются время, филиал, доступность игры и пересечение с уже
существующими бронями.

#figure(
  ```csharp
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
  ```,
  caption: [Проверки при создании брони (`api/Data/AppDbContext.cs`)],
  supplement: [Листинг],
  kind: "listing",
) <lst:booking-checks>

Создание мероприятия доступно только пользователю с ролью `GameMaster`,
причём мероприятие может быть создано только в филиале пользователя.

#figure(
  ```csharp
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
  ```,
  caption: [Создание мероприятия (`api/Data/AppDbContext.cs`)],
  supplement: [Листинг],
  kind: "listing",
) <lst:create-event>

Закупка сначала сохраняется как заявка со статусом `Planned`. После
подтверждения создаются физические копии игр в выбранном филиале.

#figure(
  ```csharp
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
  ```,
  caption: [Создание заявки на закупку (`api/Data/AppDbContext.cs`)],
  supplement: [Листинг],
  kind: "listing",
) <lst:purchase-request>

#figure(
  ```csharp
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
  ```,
  caption: [Подтверждение закупки (`api/Data/AppDbContext.cs`)],
  supplement: [Листинг],
  kind: "listing",
) <lst:complete-purchase>

Перемещение копии между филиалами фиксируется заявкой со статусом `Completed`.
Выданную игру перемещать нельзя.

#figure(
  ```csharp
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
  ```,
  caption: [Перемещение игры между филиалами (`api/Data/AppDbContext.cs`)],
  supplement: [Листинг],
  kind: "listing",
) <lst:transfer>

= Авторизация и регистрация

DTO для входа и регистрации определены в `api/Models/Dtos.cs`. Регистрация
принимает список ролей `Roles` и идентификатор филиала `BranchId`.

#figure(
  ```csharp
  /// <summary>Данные формы входа.</summary>
  public sealed record LoginRequest(string? Username, string? Password);

  /// <summary>Данные формы регистрации: пользователь может выбрать несколько ролей сразу.</summary>
  public sealed record RegisterRequest(
      string? Username,
      string? Password,
      List<string>? Roles,
      int? BranchId);
  ```,
  caption: [DTO авторизации (`api/Models/Dtos.cs`)],
  supplement: [Листинг],
  kind: "listing",
) <lst:auth-dto>

Серверный метод входа проверяет логин и пароль, а roles возвращает в ответе.
Роль в форме входа не выбирается.

#figure(
  ```csharp
  // POST: api/auth/login
  // Тело запроса: { "username": "...", "password": "..." }
  [HttpPost("login")]
  public async Task<IActionResult> Login([FromBody] LoginRequest request) {
      if (string.IsNullOrWhiteSpace(request.Username) || string.IsNullOrWhiteSpace(request.Password)) {
          return BadRequest(new { message = "Введите имя пользователя и пароль." });
      }

      var user = await _context.AuthenticateAsync(request.Username.Trim(), request.Password);
      if (user == null) {
          return Unauthorized(new { message = "Неверный логин или пароль." });
      }

      return Ok(ToResponse(user));
  }
  ```,
  caption: [Метод входа (`api/Controllers/AuthController.cs`)],
  supplement: [Листинг],
  kind: "listing",
) <lst:login>

При регистрации принимаются только строковые названия ролей. Числовые
значения `enum` отклоняются, дубли и лишняя роль `Visitor` удаляются
методом `NormalizeRoles`.

#figure(
  ```csharp
  var roles = new List<UserRole>();
  foreach (var raw in request.Roles ?? new List<string>()) {
      var roleName = raw?.Trim();
      // Принимаем только названия ролей: числовые значения enum не должны давать лишние права.
      if (string.IsNullOrEmpty(roleName) ||
          !Enum.GetNames<UserRole>().Any(name =>
              string.Equals(name, roleName, StringComparison.OrdinalIgnoreCase))) {
          return BadRequest(new { message = $"Неизвестная роль: {raw}" });
      }

      roles.Add(Enum.Parse<UserRole>(roleName, ignoreCase: true));
  }

  roles = AntiCafe.ORM.Class.User.NormalizeRoles(roles);
  ```,
  caption: [Проверка ролей при регистрации (`api/Controllers/AuthController.cs`)],
  supplement: [Листинг],
  kind: "listing",
) <lst:register-roles>

Ответ сервера содержит и основную роль `role`, и полный список ролей `roles`.

#figure(
  ```csharp
  private static object ToResponse(AntiCafe.ORM.Class.User user) => new {
      id = user.Id,
      username = user.Name,
      name = user.Name,
      role = user.PrimaryRole.ToString().ToLowerInvariant(),
      roles = user.Roles.Select(r => r.ToString().ToLowerInvariant()).ToList(),
      branchId = user.BranchId,
      branchName = BranchDirectory.GetName(user.BranchId)
  };
  ```,
  caption: [Формирование ответа авторизации (`api/Controllers/AuthController.cs`)],
  supplement: [Листинг],
  kind: "listing",
) <lst:auth-response>

= Клиентская часть

Сетевой слой, в котором собраны запросы к API, находится в `frontend/js/api.js`.
Методы `login` и `register` отправляют JSON в API.

#figure(
  ```javascript
  window.ApiService = {
      // ============ Авторизация ============
      login: async (username, password) => {
          return await apiRequest(`${API_BASE}/auth/login`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ username, password })
          });
      },

      register: async (data) => {
          return await apiRequest(`${API_BASE}/auth/register`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(data)
          });
      },
  ```,
  caption: [Методы авторизации клиента (`frontend/js/api.js`)],
  supplement: [Листинг],
  kind: "listing",
) <lst:api-auth>

Форма входа передаёт только логин и пароль. Перенаправление выполняется
после получения ролей от сервера.

#figure(
  ```javascript
  loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      clearError(loginForm);

      try {
          const user = await window.ApiService.login(
              usernameInput.value.trim(),
              passwordInput.value
          );
          finishAuth(user);
      } catch (error) {
          showError(loginForm, error.message);
      }
  });
  ```,
  caption: [Обработка входа (`frontend/js/auth.js`)],
  supplement: [Листинг],
  kind: "listing",
) <lst:login-form>

Навигация строится по всем ролям пользователя. Порядок ролей определяет,
какая панель открывается первой после входа.

#figure(
  ```javascript
  // Единая навигация по ролям.
  // Пользователь может совмещать несколько ролей, поэтому меню собирается как
  // объединение разделов всех его ролей: панели и пункты не теряются при переходах.
  (() => {
      const user = JSON.parse(localStorage.getItem("currentUser") || "null");
      const currentFile = window.location.pathname.split("/").pop() || "index.html";

      // Приоритет определяет, какая панель открывается первой после входа.
      const ROLE_ORDER = ["manager", "admin", "gamemaster", "visitor"];
  ```,
  caption: [Формирование навигации (`frontend/js/nav.js`)],
  supplement: [Листинг],
  kind: "listing",
) <lst:nav>

= Заключение

В ходе работы спроектирована и реализована система управления игротекой
антикафе. Серверная часть построена на ASP.NET Core и EF Core, данные хранятся
в PostgreSQL. Клиентская часть реализована на HTML, CSS и JavaScript.

Модель данных включает пользователей с несколькими ролями, игры, бронирования,
мероприятия и заявки на пополнение игротеки. Бизнес-правила реализованы в слое
данных: проверка прав пользователя, ограничение брони по времени, контроль
доступности и состояния игр, создание закупок и перемещение копий между
филиалами.

Использование нескольких ролей позволяет одной учётной записи совмещать
обязанности игромастера, администратора филиала и менеджера сети. При этом
вход в систему выполняется только по логину и паролю, а набор прав и стартовая
страница определяются сервером на основе сохранённых ролей пользователя.
