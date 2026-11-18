using AntiCafe.API.Dtos;
using AntiCafe.ORM;
using AntiCafe.ORM.Data;
using Microsoft.AspNetCore.Mvc;

namespace AntiCafe.Controllers {
    [ApiController]
    [Route("api/auth")]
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

            return Ok(new {
                id = user.Id,
                username = user.Name,
                name = user.Name,
                role = user.Role.ToString().ToLowerInvariant(),
                branchId = user.BranchId,
                branchName = BranchDirectory.GetName(user.BranchId)
            });
        }
    }
}
