using AntiCafe.API.Dtos;
using AntiCafe.ORM;
using AntiCafe.ORM.Class;
using Microsoft.AspNetCore.Mvc;

namespace AntiCafe.API.Controllers {
    // Маршрут задан явно: фронтенд обращается к /api/gamemaster/...
    [ApiController]
    [Route("api/gamemaster")]
    public class GameMastersController : ControllerBase {
        private readonly AppDbContext _context;

        public GameMastersController(AppDbContext context) {
            _context = context;
        }

        // POST: api/gamemaster/create-event?creatorId=3&gameId=1&title=...&eventTime=2026-11-10T19:00&branchId=1
        [HttpPost("create-event")]
        public async Task<IActionResult> CreateEvent(
            [FromQuery] int creatorId,
            [FromQuery] int gameId,
            [FromQuery] string title,
            [FromQuery] DateTime eventTime,
            [FromQuery] int branchId) {

            if (string.IsNullOrWhiteSpace(title)) {
                return BadRequest(new { message = "Укажите название мероприятия." });
            }

            if (await _context.GetGameAsync(gameId) == null) {
                return BadRequest(new { message = "Выбранная игра не найдена." });
            }

            try {
                var created = await _context.CreateEventAsync(creatorId, gameId, title.Trim(), eventTime, branchId);
                return Ok(new {
                    created.Id,
                    created.Title,
                    created.EventTime,
                    created.GameId,
                    created.CreatorId,
                    created.BranchId
                });
            } catch (InvalidOperationException ex) {
                return BadRequest(new { message = ex.Message });
            }
        }

        // GET: api/gamemaster/events?branchId=1
        [HttpGet("events")]
        public async Task<ActionResult<IEnumerable<EventDto>>> GetEvents([FromQuery] int? branchId = null) {
            var events = await _context.GetEventsAsync(branchId);
            return Ok(events.Select(e => e.ToDto()));
        }

        // DELETE: api/gamemaster/events/5?creatorId=3
        [HttpDelete("events/{id:int}")]
        public async Task<IActionResult> DeleteEvent(int id, [FromQuery] int creatorId) {
            var deleted = await _context.DeleteEventAsync(id, creatorId);
            if (!deleted) {
                return BadRequest(new { message = "Мероприятие не найдено или создано другим игромастером." });
            }
            return Ok(new { message = "Мероприятие удалено." });
        }

        // GET: api/gamemaster/expertise?masterId=3
        [HttpGet("expertise")]
        public async Task<ActionResult<IEnumerable<ExpertiseGameDto>>> GetExpertise([FromQuery] int masterId) {
            var games = await _context.GetExpertiseAsync(masterId);
            return Ok(games.Select(g => g.ToExpertiseDto()));
        }

        // POST: api/gamemaster/expertise?masterId=3&gameId=1
        [HttpPost("expertise")]
        public async Task<IActionResult> AddExpertise([FromQuery] int masterId, [FromQuery] int gameId) {
            try {
                var added = await _context.AddExpertiseAsync(masterId, gameId);
                return Ok(new {
                    message = added
                        ? "Игра добавлена в список экспертизы игромастера."
                        : "Эта игра уже есть в списке экспертизы."
                });
            } catch (InvalidOperationException ex) {
                return BadRequest(new { message = ex.Message });
            }
        }

        // DELETE: api/gamemaster/expertise?masterId=3&gameId=1
        [HttpDelete("expertise")]
        public async Task<IActionResult> RemoveExpertise([FromQuery] int masterId, [FromQuery] int gameId) {
            var removed = await _context.RemoveExpertiseAsync(masterId, gameId);
            if (!removed) {
                return BadRequest(new { message = "Игра не найдена в списке экспертизы игромастера." });
            }

            return Ok(new { message = "Игра убрана из списка экспертизы." });
        }

        // GET: api/gamemaster/participants?branchId=1 — посетители для сообщений
        [HttpGet("participants")]
        public async Task<ActionResult<IEnumerable<EventParticipantDto>>> GetParticipants([FromQuery] int? branchId = null) {
            var users = await _context.GetEventParticipantsAsync(branchId);
            return Ok(users.Select(u => u.ToParticipantDto()));
        }

        // POST: api/gamemaster/events/5/message?creatorId=3&recipientId=1
        // Тело запроса: { "text": "..." }
        [HttpPost("events/{id:int}/message")]
        public async Task<IActionResult> SendEventMessage(
            int id,
            [FromQuery] int creatorId,
            [FromQuery] int recipientId,
            [FromBody] EventMessageCreate request) {

            if (string.IsNullOrWhiteSpace(request.Text)) {
                return BadRequest(new { message = "Введите текст сообщения." });
            }

            if (request.Text.Trim().Length > 1000) {
                return BadRequest(new { message = "Сообщение слишком длинное (максимум 1000 символов)." });
            }

            try {
                var message = await _context.SendEventMessageAsync(id, creatorId, recipientId, request.Text);
                return Ok(new {
                    message = "Сообщение отправлено участнику.",
                    message.Id
                });
            } catch (InvalidOperationException ex) {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}
