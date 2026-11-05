using System;

namespace AntiCafe.ORM.Class {
    public class Event {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;

        public int CreatorId { get; set; }
        public User Creator { get; set; } = null!;

        public int GameId { get; set; }
        public Game Game { get; set; } = null!;

        public DateTime EventTime { get; set; }
        public int BranchId { get; set; } // Филиал, где проходит игра
    }
}
