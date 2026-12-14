using AntiCafe.API.Dtos;
using AntiCafe.ORM;
using AntiCafe.ORM.Class;
using AntiCafe.ORM.Data;
using Microsoft.AspNetCore.Mvc;

namespace AntiCafe.API.Controllers {
    [Route("api/manager")]
    [ApiController]
    public class ManagerController : ControllerBase {
        private readonly AppDbContext _context;

        public ManagerController(AppDbContext context) {
            _context = context;
        }

        // GET: api/manager/stats — общая статистика по сети
        [HttpGet("stats")]
        public async Task<IActionResult> GetStats() {
            return Ok(new {
                totalGames = await _context.GetGamesCountAsync(),
                activeLoans = await _context.GetActiveLoansCountAsync(),
                maintenance = await _context.GetMaintenanceCountAsync(),
                activeBookings = await _context.GetActiveBookingsCountAsync(),
                plannedRequests = await _context.GetPlannedRequestsCountAsync(),
                popularGames = await _context.GetGamesPopularitySnapshotAsync(),
                branches = await _context.GetBranchStatsAsync()
            });
        }

        // GET: api/manager/branches — только сводка по филиалам
        [HttpGet("branches")]
        public async Task<IActionResult> GetBranches() {
            return Ok(await _context.GetBranchStatsAsync());
        }

        // POST: api/manager/toggle-availability?gameId=1&isAvailable=false
        [HttpPost("toggle-availability")]
        public async Task<IActionResult> ToggleAvailability([FromQuery] int gameId, [FromQuery] bool isAvailable) {
            if (await _context.GetGameAsync(gameId) == null) {
                return NotFound(new { message = "Игра не найдена." });
            }

            await _context.ToggleGlobalAvailabilityAsync(gameId, isAvailable);
            return Ok(new {
                message = isAvailable
                    ? "Игра снова доступна во всех филиалах сети."
                    : "Игра скрыта из общего каталога сети.",
                gameId,
                availableGlobal = isAvailable
            });
        }

        // GET: api/manager/requests — заявки на закупку и перемещение
        [HttpGet("requests")]
        public async Task<ActionResult<IEnumerable<InventoryRequestDto>>> GetRequests() {
            var requests = await _context.GetInventoryRequestsAsync();
            return Ok(requests.Select(r => r.ToDto()));
        }

        // POST: api/manager/purchases?title=Wingspan&branchId=2&quantity=2&amount=9000&notes=...
        [HttpPost("purchases")]
        public async Task<IActionResult> CreatePurchase(
            [FromQuery] string title,
            [FromQuery] int branchId,
            [FromQuery] int quantity,
            [FromQuery] decimal amount,
            [FromQuery] string? notes = null) {

            try {
                var request = await _context.CreatePurchaseRequestAsync(title, branchId, quantity, amount, notes);
                return Ok(new {
                    message = "Заявка на закупку создана.",
                    request.Id,
                    request.Title,
                    request.Quantity,
                    request.Amount,
                    request.Status
                });
            } catch (InvalidOperationException ex) {
                return BadRequest(new { message = ex.Message });
            }
        }

        // POST: api/manager/purchases/5/complete — подтвердить закупку и создать копии
        [HttpPost("purchases/{id:int}/complete")]
        public async Task<IActionResult> CompletePurchase(int id) {
            var completed = await _context.CompletePurchaseRequestAsync(id);
            if (!completed) {
                return BadRequest(new { message = "Заявка не найдена или уже обработана." });
            }

            return Ok(new { message = "Закупка выполнена: копии добавлены в каталог филиала." });
        }

        // POST: api/manager/requests/5/cancel
        [HttpPost("requests/{id:int}/cancel")]
        public async Task<IActionResult> CancelRequest(int id) {
            var cancelled = await _context.CancelRequestAsync(id);
            if (!cancelled) {
                return BadRequest(new { message = "Заявка не найдена или уже обработана." });
            }

            return Ok(new { message = "Заявка отменена." });
        }

        // GET: api/manager/support — обращения посетителей в техподдержку
        [HttpGet("support")]
        public async Task<ActionResult<IEnumerable<SupportRequestDto>>> GetSupportRequests([FromQuery] bool activeOnly = false) {
            var requests = await _context.GetSupportRequestsAsync(activeOnly: activeOnly);
            return Ok(requests.Select(r => r.ToDto()));
        }

        // POST: api/manager/support/5/answer?answer=...
        [HttpPost("support/{id:int}/answer")]
        public async Task<IActionResult> AnswerSupportRequest(int id, [FromQuery] string answer) {
            if (string.IsNullOrWhiteSpace(answer)) {
                return BadRequest(new { message = "Введите ответ на обращение." });
            }

            if (answer.Trim().Length > 2000) {
                return BadRequest(new { message = "Ответ слишком длинный (максимум 2000 символов)." });
            }

            var answered = await _context.AnswerSupportRequestAsync(id, answer);
            if (!answered) {
                return BadRequest(new { message = "Обращение не найдено." });
            }

            return Ok(new { message = "Ответ отправлен, обращение закрыто." });
        }

        // POST: api/manager/transfer?gameId=1&toBranchId=2&notes=...
        [HttpPost("transfer")]
        public async Task<IActionResult> Transfer(
            [FromQuery] int gameId,
            [FromQuery] int toBranchId,
            [FromQuery] string? notes = null) {

            if (!BranchDirectory.Exists(toBranchId)) {
                return BadRequest(new { message = "Филиал назначения не найден." });
            }

            var moved = await _context.TransferGameAsync(gameId, toBranchId, notes);
            if (!moved) {
                return BadRequest(new { message = "Не удалось переместить игру: она выдана гостю, уже находится в этом филиале или не найдена." });
            }

            return Ok(new { message = $"Игра перемещена в «{BranchDirectory.GetName(toBranchId)}»." });
        }
    }
}
