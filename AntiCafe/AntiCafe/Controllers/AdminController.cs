using AntiCafe.API.Dtos;
using AntiCafe.ORM;
using AntiCafe.ORM.Class;
using Microsoft.AspNetCore.Mvc;

namespace AntiCafe.API.Controllers {
    [ApiController]
    [Route("api/admin")]
    public class AdminController : ControllerBase {
        private readonly AppDbContext _context;

        public AdminController(AppDbContext context) {
            _context = context;
        }

        // GET: api/admin/inventory?branchId=1 — все игры филиала (включая скрытые из общего каталога)
        [HttpGet("inventory")]
        public async Task<ActionResult<IEnumerable<GameDto>>> GetInventory([FromQuery] int? branchId = null) {
            var games = await _context.GetGamesAsync(includeHidden: true, branchId);
            return Ok(games.Select(g => g.ToDto()));
        }

        // GET: api/admin/loans?branchId=1 — игры, которые сейчас на руках у гостей
        [HttpGet("loans")]
        public async Task<ActionResult<IEnumerable<GameDto>>> GetActiveLoans([FromQuery] int? branchId = null) {
            var games = await _context.GetGamesAsync(includeHidden: true, branchId);
            return Ok(games.Where(g => g.Status == GameStatus.Loaned).Select(g => g.ToDto()));
        }

        // POST: api/admin/checkout?gameId=1&tableInfo=Стол №5&branchId=1
        [HttpPost("checkout")]
        public async Task<IActionResult> Checkout(
            [FromQuery] int gameId,
            [FromQuery] string tableInfo,
            [FromQuery] int? branchId = null) {

            if (string.IsNullOrWhiteSpace(tableInfo)) {
                return BadRequest(new { message = "Укажите имя гостя или номер стола." });
            }

            var result = await _context.CheckoutGameAsync(gameId, tableInfo.Trim(), branchId);
            if (!result) {
                return BadRequest(new { message = "Не удалось выдать игру: она уже выдана, заблокирована, находится в другом филиале или не найдена." });
            }

            return Ok(new { message = "Игра успешно выдана за стол." });
        }

        // POST: api/admin/return?gameId=1&isDamaged=false&condition=Good&branchId=1
        [HttpPost("return")]
        public async Task<IActionResult> Return(
            [FromQuery] int gameId,
            [FromQuery] bool isDamaged,
            [FromQuery] GameCondition? condition = null,
            [FromQuery] int? branchId = null) {

            var result = await _context.ReturnGameAsync(gameId, isDamaged, branchId, condition);
            if (!result) {
                return BadRequest(new { message = "Не удалось принять игру: возможно, она не была выдана или принадлежит другому филиалу." });
            }

            return Ok(new { message = isDamaged
                ? "Игра принята и отправлена в ремонт."
                : "Игра успешно возвращена на полку." });
        }

        // POST: api/admin/condition?gameId=1&condition=Worn
        [HttpPost("condition")]
        public async Task<IActionResult> SetCondition([FromQuery] int gameId, [FromQuery] GameCondition condition) {
            var updated = await _context.SetConditionAsync(gameId, condition);
            if (!updated) {
                return NotFound(new { message = "Игра не найдена." });
            }

            return Ok(new { message = $"Состояние обновлено: {condition.ToRussian()}." });
        }

        // POST: api/admin/maintenance?gameId=1&inMaintenance=true
        [HttpPost("maintenance")]
        public async Task<IActionResult> SetMaintenance([FromQuery] int gameId, [FromQuery] bool inMaintenance) {
            var updated = await _context.SetMaintenanceAsync(gameId, inMaintenance);
            if (!updated) {
                return BadRequest(new { message = "Не удалось изменить статус ремонта. Проверьте, не выдана ли игра." });
            }

            return Ok(new { message = inMaintenance
                ? "Игра отправлена в ремонт."
                : "Игра возвращена на полку." });
        }

        // GET: api/admin/bookings?branchId=1 — активные брони филиала
        [HttpGet("bookings")]
        public async Task<ActionResult<IEnumerable<BookingDto>>> GetBookings(
            [FromQuery] int? branchId = null,
            [FromQuery] bool activeOnly = true) {

            var bookings = await _context.GetBookingsAsync(branchId: branchId, activeOnly: activeOnly);
            return Ok(bookings.Select(b => b.ToDto()));
        }

        // POST: api/admin/bookings/5/complete
        [HttpPost("bookings/{id:int}/complete")]
        public async Task<IActionResult> CompleteBooking(int id) {
            var completed = await _context.CompleteBookingAsync(id);
            if (!completed) {
                return BadRequest(new { message = "Бронь не найдена или уже неактивна." });
            }

            return Ok(new { message = "Бронь отмечена как завершённая." });
        }
    }
}
