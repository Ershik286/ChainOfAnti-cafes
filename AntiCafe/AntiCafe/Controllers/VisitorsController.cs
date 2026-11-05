using AntiCafe.API.Dtos;
using AntiCafe.ORM;
using AntiCafe.ORM.Class;
using AntiCafe.ORM.Data;
using Microsoft.AspNetCore.Mvc;

namespace AntiCafe.Controllers {
    [Route("api/visitors")]
    [ApiController]
    public class VisitorsController : ControllerBase {
        private readonly AppDbContext _context;

        public VisitorsController(AppDbContext context) {
            _context = context;
        }

        // GET: api/visitors/branches — список филиалов сети
        [HttpGet("branches")]
        public IActionResult GetBranches() {
            return Ok(BranchDirectory.All);
        }

        // GET: api/visitors/catalog — доступные игры сети
        [HttpGet("catalog")]
        public async Task<IActionResult> GetCatalog([FromQuery] int? branchId = null) {
            var games = await _context.GetGamesAsync(includeHidden: false, branchId);
            return Ok(games.Select(g => g.ToDto()));
        }

        // GET: api/visitors/schedule — расписание мероприятий
        [HttpGet("schedule")]
        public async Task<IActionResult> GetSchedule([FromQuery] int? branchId = null) {
            var events = await _context.GetEventsAsync(branchId);
            return Ok(events.Select(e => e.ToDto()));
        }

        // GET: api/visitors/bookings?userId=1 — брони гостя
        [HttpGet("bookings")]
        public async Task<IActionResult> GetBookings([FromQuery] int userId) {
            var bookings = await _context.GetBookingsAsync(userId: userId, activeOnly: false);
            return Ok(bookings.Select(b => b.ToDto()));
        }

        // POST: api/visitors/bookings?userId=1&type=Game&gameId=1&branchId=1&startTime=...&endTime=...
        [HttpPost("bookings")]
        public async Task<IActionResult> CreateBooking(
            [FromQuery] int userId,
            [FromQuery] BookingKind type,
            [FromQuery] int? gameId,
            [FromQuery] int branchId,
            [FromQuery] DateTime startTime,
            [FromQuery] DateTime endTime,
            [FromQuery] string? tableInfo = null,
            [FromQuery] string? comment = null) {

            try {
                var booking = await _context.CreateBookingAsync(
                    userId, type, gameId, branchId, startTime, endTime, tableInfo, comment);

                return Ok(new {
                    message = type == BookingKind.Game
                        ? "Игра успешно забронирована."
                        : "Стол успешно забронирован.",
                    booking.Id,
                    booking.StartTime,
                    booking.EndTime
                });
            } catch (InvalidOperationException ex) {
                return BadRequest(new { message = ex.Message });
            }
        }

        // DELETE: api/visitors/bookings/5?userId=1
        [HttpDelete("bookings/{id:int}")]
        public async Task<IActionResult> CancelBooking(int id, [FromQuery] int userId) {
            var cancelled = await _context.CancelBookingAsync(id, userId);
            if (!cancelled) {
                return BadRequest(new { message = "Бронь не найдена или уже неактивна." });
            }

            return Ok(new { message = "Бронь отменена." });
        }
    }
}
