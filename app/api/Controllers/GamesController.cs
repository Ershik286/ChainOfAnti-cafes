using AntiCafe.API.Dtos;
using AntiCafe.ORM;
using AntiCafe.ORM.Class;
using Microsoft.AspNetCore.Mvc;

namespace AntiCafe.API.Controllers {
    [ApiController]
    [Route("api/games")]
    public class GamesController : ControllerBase {
        private readonly AppDbContext _context;

        public GamesController(AppDbContext context) {
            _context = context;
        }

        // GET: api/games — публичный каталог (только доступные в сети игры).
        // GET: api/games?includeHidden=true&branchId=1 — полный каталог для персонала.
        [HttpGet]
        public async Task<ActionResult<IEnumerable<GameDto>>> GetAll(
            [FromQuery] bool includeHidden = false,
            [FromQuery] int? branchId = null) {

            var games = await _context.GetGamesAsync(includeHidden, branchId);
            return Ok(games.Select(g => g.ToDto()));
        }

        // GET: api/games/5
        [HttpGet("{id:int}")]
        public async Task<ActionResult<GameDto>> GetById(int id) {
            var game = await _context.GetGameAsync(id);
            if (game == null) return NotFound(new { message = "Игра не найдена." });
            return Ok(game.ToDto());
        }

        // POST: api/games/checkout?gameId=1&tableInfo=Стол №5
        [HttpPost("checkout")]
        public async Task<IActionResult> Checkout([FromQuery] int gameId, [FromQuery] string tableInfo) {
            if (string.IsNullOrWhiteSpace(tableInfo)) {
                return BadRequest(new { message = "Укажите имя гостя или номер стола." });
            }

            var result = await _context.CheckoutGameAsync(gameId, tableInfo.Trim());
            if (!result) {
                return BadRequest(new { message = "Не удалось выдать игру. Возможно, она занята." });
            }

            return Ok(new { message = "Игра успешно выдана за стол." });
        }
    }
}
