namespace AntiCafe.ORM.Class {
    public enum UserRole {
        Visitor,      
        Admin,        
        GameMaster,   
        Manager      
    }

    public class User {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
        public bool IsActive { get; set; } = false;
        public DateOnly DateLastActive { get; set; }
        public UserRole Role { get; set; } = UserRole.Visitor;

        public int? BranchId { get; set; }

        public User() { }

        public User(string name, string password, UserRole role, int? branchId = null) {
            Name = name;
            Password = password;
            Role = role;
            BranchId = branchId;
            DateLastActive = DateOnly.FromDateTime(DateTime.Now);
        }

        private readonly List<Game> _masteredGames = new List<Game>();

        public IReadOnlyCollection<Game> MasteredGames => _masteredGames.AsReadOnly();
        public void AddExpertGame(Game game) {
            if (game == null)
                throw new ArgumentNullException(nameof(game));

            if (this.Role != UserRole.GameMaster) {
                throw new InvalidOperationException(
                    "Только пользователи с ролью Игромастер могут владеть экспертными играми.");
            }

            if (!_masteredGames.Contains(game)) {
                _masteredGames.Add(game);
            }
        }

        public void RemoveExpertGame(Game game) {
            if (game == null)
                throw new ArgumentNullException(nameof(game));

            _masteredGames.Remove(game);
        }
    }
}
