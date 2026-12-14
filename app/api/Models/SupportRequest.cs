using System;

namespace AntiCafe.ORM.Class {
    public enum SupportRequestStatus {
        New,        // Новое обращение, ещё не рассмотрено
        InProgress, // В работе
        Resolved    // Решено, дан ответ
    }

    /// <summary>
    /// Обращение посетителя в техподдержку. Запрос хранится в базе,
    /// чтобы менеджер сети мог ответить и закрыть обращение.
    /// </summary>
    public class SupportRequest {
        public int Id { get; set; }

        // Автор обращения. Может быть null, если учётную запись удалили.
        public int? UserId { get; set; }
        public User? User { get; set; }

        // Имя сохраняем отдельно: обращение остаётся читаемым и без связанного пользователя.
        public string UserName { get; set; } = string.Empty;

        public string Subject { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;

        public SupportRequestStatus Status { get; set; } = SupportRequestStatus.New;

        public string? Answer { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? AnsweredAt { get; set; }
    }

    /// <summary>Русские подписи статусов обращений для интерфейса.</summary>
    public static class SupportRequestStatusExtensions {
        public static string ToRussian(this SupportRequestStatus status) => status switch {
            SupportRequestStatus.New => "Новое",
            SupportRequestStatus.InProgress => "В работе",
            SupportRequestStatus.Resolved => "Решено",
            _ => status.ToString()
        };
    }
}
