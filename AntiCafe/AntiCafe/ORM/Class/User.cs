namespace AntiCafe.ORM.Class {
    public class User {
        public int Id { get; set; }
        public string Name { get; set; }
        protected string password { get; set; }
        protected bool isActive { get; set; } = false;
        protected DateOnly dateLastActive { get; set; }
        public User() {
            Name = "GenerateLogin" + Id.ToString();
        }
        public User(string name) {
            //проверка есть ли другие такие пользователи
            //присвоить id
            this.Name = name;
        }
        public User(string name, string password) {
            this.Name = name;
            this.password = password;
        }
    }
}
