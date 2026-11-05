namespace AntiCafe.ORM.Class {
    public enum GameStatus {
        Available,   // Доступна на полке
        Loaned,      // Выдана гостям за стол
        Maintenance  // В ремонте / повреждены компоненты
    }

    public enum GameCondition {
        Excellent,   // Отличное
        Good,        // Хорошее
        Worn,        // Потрёпанное
        Damaged      // Повреждено
    }

    public class Game {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public GameStatus Status { get; set; } = GameStatus.Available;
        public bool AvailableGlobal { get; set; } = true;
        public string? CurrentLoanInfo { get; set; }

        // Филиал, которому принадлежит физическая копия
        public int? BranchId { get; set; }

        // Описание для каталога и правила игры
        public string Genre { get; set; } = string.Empty;
        public int MinPlayers { get; set; } = 2;
        public int MaxPlayers { get; set; } = 4;
        public int DurationMinutes { get; set; } = 60;
        public string Description { get; set; } = string.Empty;
        public string Rules { get; set; } = string.Empty;

        // Состояние экземпляра и закупочная стоимость
        public GameCondition Condition { get; set; } = GameCondition.Good;
        public decimal Price { get; set; }

        public List<User> Experts { get; set; } = new List<User>();
    }

    /// <summary>Русские подписи статусов для интерфейса.</summary>
    public static class GameStatusExtensions {
        public static string ToRussian(this GameStatus status) => status switch {
            GameStatus.Available => "Доступна",
            GameStatus.Loaned => "Выдана",
            GameStatus.Maintenance => "В ремонте",
            _ => status.ToString()
        };

        public static string ToRussian(this GameCondition condition) => condition switch {
            GameCondition.Excellent => "Отличное",
            GameCondition.Good => "Хорошее",
            GameCondition.Worn => "Потрёпанное",
            GameCondition.Damaged => "Повреждено",
            _ => condition.ToString()
        };
    }
}
