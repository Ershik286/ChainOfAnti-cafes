using System;

namespace AntiCafe.ORM.Class {
    /// <summary>
    /// Сообщение игромастера участнику о запланированном мероприятии.
    /// Прецедент «Отправить участнику сообщение о мероприятии».
    /// </summary>
    public class EventMessage {
        public int Id { get; set; }

        public int EventId { get; set; }
        public Event Event { get; set; } = null!;

        public int SenderId { get; set; }
        public User Sender { get; set; } = null!;

        public int RecipientId { get; set; }
        public User Recipient { get; set; } = null!;

        public string Text { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
