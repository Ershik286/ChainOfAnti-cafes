using System;

namespace AntiCafe.ORM.Class {
    public enum BookingKind {
        Game,   // Бронь конкретной игры
        Table   // Бронь стола для игры
    }

    public enum BookingStatus {
        Active,     // Действует
        Completed,  // Завершена
        Cancelled   // Отменена гостем
    }

    /// <summary>Бронирование игры или стола посетителем.</summary>
    public class Booking {
        public int Id { get; set; }

        public int UserId { get; set; }
        public User User { get; set; } = null!;

        public int? GameId { get; set; }
        public Game? Game { get; set; }

        public int BranchId { get; set; }
        public BookingKind BookingType { get; set; } = BookingKind.Game;
        public BookingStatus Status { get; set; } = BookingStatus.Active;

        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }

        public string? TableInfo { get; set; }
        public string? Comment { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        // Оплата игры: сумма к оплате и факт оплаты.
        public decimal Amount { get; set; }
        public bool IsPaid { get; set; }
        public DateTime? PaidAt { get; set; }
    }

    public static class BookingExtensions {
        public static string ToRussian(this BookingKind kind) => kind switch {
            BookingKind.Game => "Игра",
            BookingKind.Table => "Стол",
            _ => kind.ToString()
        };

        public static string ToRussian(this BookingStatus status) => status switch {
            BookingStatus.Active => "Активна",
            BookingStatus.Completed => "Завершена",
            BookingStatus.Cancelled => "Отменена",
            _ => status.ToString()
        };
    }
}
