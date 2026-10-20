namespace AntiCafe.ORM.Class {
    public class Game {
        public int Id { get; set; }
        public string Name { get; set; }
        private int countUsing = 0;
        private List<GameMaster> gameMastersExperts = new List<GameMaster>();
        public Game() {
            Name = "Game" + Id.ToString();
        }
    }
}
