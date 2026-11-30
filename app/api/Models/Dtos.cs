using AntiCafe.ORM.Class;
using AntiCafe.ORM.Data;

namespace AntiCafe.API.Dtos {
    /// <summary>Данные формы входа.</summary>
    public sealed record LoginRequest(string? Username, string? Password);

    /// <summary>Данные формы регистрации: пользователь может выбрать несколько ролей сразу.</summary>
    public sealed record RegisterRequest(
        string? Username,
        string? Password,
        List<string>? Roles,
        int? BranchId);

    /// <summary>Игра в ответах API (enum статуса отдаём строкой).</summary>
    public sealed record GameDto(
        int Id,
        string Title,
        string Status,
        string StatusText,
        bool AvailableGlobal,
        string? CurrentLoanInfo,
        int? BranchId,
        string BranchName,
        string Genre,
        int MinPlayers,
        int MaxPlayers,
        int DurationMinutes,
        string Description,
        string Rules,
        string Condition,
        string ConditionText,
        decimal Price);

    /// <summary>Мероприятие в расписании игромастера.</summary>
    public sealed record EventDto(
        int Id,
        string Title,
        DateTime EventTime,
        int GameId,
        string GameTitle,
        int CreatorId,
        string CreatorName,
        int BranchId,
        string BranchName);

    /// <summary>Бронирование игры или стола.</summary>
    public sealed record BookingDto(
        int Id,
        int UserId,
        string UserName,
        int? GameId,
        string? GameTitle,
        int BranchId,
        string BranchName,
        string BookingType,
        string BookingTypeText,
        DateTime StartTime,
        DateTime EndTime,
        string? TableInfo,
        string? Comment,
        string Status,
        string StatusText,
        DateTime CreatedAt);

    /// <summary>Сводка по одному филиалу для дашборда менеджера.</summary>
    public sealed record BranchStatsDto(
        int BranchId,
        string BranchName,
        int TotalGames,
        int AvailableGames,
        int LoanedGames,
        int MaintenanceGames,
        int ActiveBookings,
        int UpcomingEvents);

    /// <summary>Заявка на закупку или перемещение игры.</summary>
    public sealed record InventoryRequestDto(
        int Id,
        string RequestType,
        string RequestTypeText,
        int? GameId,
        string Title,
        int? FromBranchId,
        string FromBranchName,
        int? ToBranchId,
        string ToBranchName,
        int Quantity,
        decimal Amount,
        string Status,
        string StatusText,
        string? Notes,
        DateTime CreatedAt);

    /// <summary>Игра в списке экспертизы игромастера: без привязки к филиалу и копии.</summary>
    public sealed record ExpertiseGameDto(
        int Id,
        string Title,
        string Genre);

    /// <summary>Единые преобразования сущностей в DTO.</summary>
    public static class DtoMapper {
        public static ExpertiseGameDto ToExpertiseDto(this Game game) => new(
            game.Id,
            game.Title,
            game.Genre);

        public static GameDto ToDto(this Game game) => new(
            game.Id,
            game.Title,
            game.Status.ToString(),
            game.Status.ToRussian(),
            game.AvailableGlobal,
            game.CurrentLoanInfo,
            game.BranchId,
            BranchDirectory.GetName(game.BranchId),
            game.Genre,
            game.MinPlayers,
            game.MaxPlayers,
            game.DurationMinutes,
            game.Description,
            game.Rules,
            game.Condition.ToString(),
            game.Condition.ToRussian(),
            game.Price);

        public static EventDto ToDto(this Event item) => new(
            item.Id,
            item.Title,
            item.EventTime,
            item.GameId,
            item.Game?.Title ?? string.Empty,
            item.CreatorId,
            item.Creator?.Name ?? string.Empty,
            item.BranchId,
            BranchDirectory.GetName(item.BranchId));

        public static BookingDto ToDto(this Booking booking) => new(
            booking.Id,
            booking.UserId,
            booking.User?.Name ?? string.Empty,
            booking.GameId,
            booking.Game?.Title,
            booking.BranchId,
            BranchDirectory.GetName(booking.BranchId),
            booking.BookingType.ToString(),
            booking.BookingType.ToRussian(),
            booking.StartTime,
            booking.EndTime,
            booking.TableInfo,
            booking.Comment,
            booking.Status.ToString(),
            booking.Status.ToRussian(),
            booking.CreatedAt);

        public static InventoryRequestDto ToDto(this InventoryRequest request) => new(
            request.Id,
            request.RequestType.ToString(),
            request.RequestType.ToRussian(),
            request.GameId,
            request.Title,
            request.FromBranchId,
            request.FromBranchId.HasValue ? BranchDirectory.GetName(request.FromBranchId) : "—",
            request.ToBranchId,
            BranchDirectory.GetName(request.ToBranchId),
            request.Quantity,
            request.Amount,
            request.Status.ToString(),
            request.Status.ToRussian(),
            request.Notes,
            request.CreatedAt);
    }
}
