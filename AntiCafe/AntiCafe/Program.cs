using AntiCafe.ORM;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// 1. Подключаем контекст базы данных PostgreSQL
// Используем строку подключения, которую мы прописали внутри AppDbContext
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(AppDbContext.connectionString));

// 2. Настраиваем CORS (Cross-Origin Resource Sharing)
// Это критически важно, так как у тебя обычное веб-приложение. 
// Без этого правила браузер заблокирует запросы от фронтенда (например, с localhost:5500) к API.
builder.Services.AddCors(options => {
    options.AddDefaultPolicy(policy => {
        policy.AllowAnyOrigin()   // Разрешаем запросы с любого адреса (для локальной разработки)
              .AllowAnyMethod()   // Разрешаем любые HTTP методы (GET, POST, PUT, DELETE)
              .AllowAnyHeader();  // Разрешаем любые заголовки
    });
});

builder.Services.AddControllers();

// Настройка Swagger/OpenAPI для тестирования маршрутов
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

// Настройка конвейера обработки HTTP-запросов (Middleware)
if (app.Environment.IsDevelopment()) {
    app.UseSwagger();
    app.UseSwaggerUI();
}

// Включаем CORS перед тем, как контроллеры начнут обрабатывать маршруты
app.UseCors();

app.UseHttpsRedirection();

app.UseAuthorization();

app.MapControllers();

app.Run();
