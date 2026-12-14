using AntiCafe.API.Dtos;
using AntiCafe.ORM;
using AntiCafe.ORM.Class;
using AntiCafe.ORM.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AntiCafe.Controllers {
    [Route("api/auth")]
    [ApiController]
    public class AuthController : ControllerBase {
        private readonly AppDbContext _context;

        public AuthController(AppDbContext context) {
            _context = context;
        }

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

        // POST: api/auth/register
        // Тело запроса: { "username": "...", "password": "...", "roles": ["GameMaster", "Manager"], "branchId": 1 }
        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterRequest request) {
            var username = request.Username?.Trim();
            if (string.IsNullOrWhiteSpace(username)) {
                return BadRequest(new { message = "Введите имя пользователя." });
            }

            if (username.Length > 100) {
                return BadRequest(new { message = "Имя пользователя слишком длинное." });
            }

            if (string.IsNullOrWhiteSpace(request.Password)) {
                return BadRequest(new { message = "Введите пароль." });
            }

            if (request.Password.Length < 4) {
                return BadRequest(new { message = "Пароль должен содержать минимум 4 символа." });
            }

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

            var branchId = request.BranchId;
            if (branchId.HasValue && !BranchDirectory.Exists(branchId.Value)) {
                return BadRequest(new { message = "Выбранный филиал не найден." });
            }

            if ((roles.Contains(UserRole.Admin) || roles.Contains(UserRole.GameMaster)) && !branchId.HasValue) {
                return BadRequest(new { message = "Для администратора и игромастера укажите филиал." });
            }

            // Контактный телефон нужен, чтобы посетители могли связаться с игромастером.
            var phone = string.IsNullOrWhiteSpace(request.Phone) ? null : request.Phone.Trim();
            if (phone != null && phone.Length > 30) {
                return BadRequest(new { message = "Телефон слишком длинный (максимум 30 символов)." });
            }

            if (roles.Contains(UserRole.GameMaster) && phone == null) {
                return BadRequest(new { message = "Для игромастера укажите контактный телефон." });
            }

            if (await _context.Users.AnyAsync(u => u.Name == username)) {
                return Conflict(new { message = "Пользователь с таким именем уже существует." });
            }

            var user = new User(username, request.Password, roles, branchId, phone);
            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            return Ok(ToResponse(user));
        }

        private static object ToResponse(AntiCafe.ORM.Class.User user) => new {
            id = user.Id,
            username = user.Name,
            name = user.Name,
            role = user.PrimaryRole.ToString().ToLowerInvariant(),
            roles = user.Roles.Select(r => r.ToString().ToLowerInvariant()).ToList(),
            branchId = user.BranchId,
            branchName = BranchDirectory.GetName(user.BranchId),
            phone = user.Phone
        };
    }
}
