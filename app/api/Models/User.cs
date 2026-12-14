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

        // Пользователь может совмещать несколько ролей: например, быть
        // игромастером, администратором и менеджером одновременно.
        public List<UserRole> Roles { get; set; } = new() { UserRole.Visitor };

        public int? BranchId { get; set; }

        // Контактный телефон. Обязателен для игромастера: посетители видят
        // контакты наставников и могут связаться с ними напрямую.
        public string? Phone { get; set; }

        // Чем шире полномочия, тем выше приоритет роли при входе в систему.
        private static readonly UserRole[] PrimaryRoleOrder = {
            UserRole.Manager, UserRole.Admin, UserRole.GameMaster, UserRole.Visitor
        };

        public User() { }

        public User(string name, string password, UserRole role, int? branchId = null, string? phone = null)
            : this(name, password, new[] { role }, branchId, phone) { }

        public User(string name, string password, IEnumerable<UserRole> roles, int? branchId = null, string? phone = null) {
            Name = name;
            Password = password;
            Roles = NormalizeRoles(roles);
            BranchId = branchId;
            Phone = string.IsNullOrWhiteSpace(phone) ? null : phone.Trim();
            DateLastActive = DateOnly.FromDateTime(DateTime.Now);
        }

        /// <summary>Убирает повторы и роль Visitor, если назначена хотя бы одна рабочая роль.</summary>
        public static List<UserRole> NormalizeRoles(IEnumerable<UserRole>? roles) {
            var result = (roles ?? Enumerable.Empty<UserRole>())
                .Distinct()
                .ToList();

            if (result.Count > 1) {
                result.Remove(UserRole.Visitor);
            }

            return result.Count == 0 ? new List<UserRole> { UserRole.Visitor } : result;
        }

        public bool HasRole(UserRole role) => Roles.Contains(role);

        /// <summary>Основная роль для выбора стартовой страницы после входа.</summary>
        public UserRole PrimaryRole => PrimaryRoleOrder.FirstOrDefault(Roles.Contains);

        private readonly List<Game> _masteredGames = new List<Game>();

        public IReadOnlyCollection<Game> MasteredGames => _masteredGames.AsReadOnly();
        public void AddExpertGame(Game game) {
            if (game == null)
                throw new ArgumentNullException(nameof(game));

            if (!HasRole(UserRole.GameMaster)) {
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
