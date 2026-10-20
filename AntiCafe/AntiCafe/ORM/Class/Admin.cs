namespace AntiCafe.ORM.Class {
    public class Admin : User{
        public Admin() { 
            
        }

        public Admin(string username) { 
            
        }

        public Admin(string username, string password) {
            User(username, password);
        }
    }
}
