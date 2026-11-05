using System;

namespace AntiCafe.ORM.Class {
    public enum InventoryRequestType {
        Purchase,  // План закупки
        Transfer   // Перемещение между филиалами
    }

    public enum InventoryRequestStatus {
        Planned,    // Запланировано
        Completed,  // Выполнено
        Cancelled   // Отменено
    }

    /// <summary>
    /// Заявка менеджера сети: закупка новых копий или перемещение игры между филиалами.
    /// </summary>
    public class InventoryRequest {
        public int Id { get; set; }

        public InventoryRequestType RequestType { get; set; }
        public InventoryRequestStatus Status { get; set; } = InventoryRequestStatus.Planned;

        public int? GameId { get; set; }
        public Game? Game { get; set; }

        public string Title { get; set; } = string.Empty;

        public int? FromBranchId { get; set; }
        public int? ToBranchId { get; set; }

        public int Quantity { get; set; } = 1;
        public decimal Amount { get; set; }
        public string? Notes { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }

    public static class InventoryRequestExtensions {
        public static string ToRussian(this InventoryRequestType type) => type switch {
            InventoryRequestType.Purchase => "Закупка",
            InventoryRequestType.Transfer => "Перемещение",
            _ => type.ToString()
        };

        public static string ToRussian(this InventoryRequestStatus status) => status switch {
            InventoryRequestStatus.Planned => "Запланировано",
            InventoryRequestStatus.Completed => "Выполнено",
            InventoryRequestStatus.Cancelled => "Отменено",
            _ => status.ToString()
        };
    }
}
