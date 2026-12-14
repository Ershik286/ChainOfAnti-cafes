using AntiCafe.ORM;
using AntiCafe.ORM.Data;
using Microsoft.EntityFrameworkCore;

// Папка frontend лежит рядом с проектом api: app/frontend.
// Ищем её вверх по дереву, чтобы сайт работал и при запуске из api, и из bin.
var frontendPath = ResolveFrontendPath();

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

// Настройка Swagger/OpenAPI для тестирования маршрутов.
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// 3. Статику фронтенда отдаёт сам ASP.NET Core (webroot задан выше).
// Так сайт открывается по адресу http://localhost:5000/ без отдельного веб-сервера.

var app = builder.Build();

// 4. Создаём схему БД (если её ещё нет) и наполняем демо-данными.
// EnsureCreated используется, потому что в проекте нет миграций.
using (var scope = app.Services.CreateScope()) {
    try {
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await DbInitializer.InitializeAsync(db);
    } catch (Exception ex) {
        app.Logger.LogError(ex, "Не удалось инициализировать базу данных. Проверьте, запущен ли PostgreSQL и верна ли строка подключения.");
    }
}

// Настройка конвейера обработки HTTP-запросов (Middleware)
if (app.Environment.IsDevelopment()) {
    app.UseSwagger();
    app.UseSwaggerUI();
}

// Включаем CORS перед тем, как контроллеры начнут обрабатывать маршруты.
app.UseCors();

// Статика фронтенда: /css, /js, /html
app.UseDefaultFiles();
app.UseStaticFiles();

// Без HTTPS-редиректа: фронтенд и API работают по http://localhost:5000.
app.UseAuthorization();

app.MapControllers();

// Корень сайта ведёт в публичный каталог: гость может посмотреть игры
// без входа и авторизоваться только когда захочет забронировать.
app.MapGet("/", () => Results.Redirect("/html/catalog.html"));

app.Run();

static string ResolveFrontendPath() {
    var searchStarts = new[] { Directory.GetCurrentDirectory(), AppContext.BaseDirectory };

    foreach (var start in searchStarts) {
        var directory = new DirectoryInfo(start);
        while (directory != null) {
            var candidate = Path.Combine(directory.FullName, "frontend");
            if (Directory.Exists(candidate)) {
                return candidate;
            }
            directory = directory.Parent;
        }
    }

    return Path.GetFullPath(Path.Combine(Directory.GetCurrentDirectory(), "..", "frontend"));
}
