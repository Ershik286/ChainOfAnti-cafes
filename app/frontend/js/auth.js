// Логика страницы входа. Роль определяет backend, а не выпадающий список:
// список нужен только для быстрого заполнения демо-аккаунта.
(() => {
    const ROLE_PAGES = {
        visitor: "visitors.html",
        admin: "admin.html",
        gamemaster: "gamemaster.html",
        manager: "manager.html"
    };

    const DEMO_ACCOUNTS = {
        visitor: { username: "Гость", password: "1234" },
        admin: { username: "Администратор", password: "1234" },
        gamemaster: { username: "Игромастер Алекс", password: "1234" },
        manager: { username: "Менеджер Сети", password: "1234" }
    };

    const form = document.getElementById("loginForm");
    if (!form) return;

    const usernameInput = document.getElementById("username");
    const passwordInput = document.getElementById("password");
    const roleSelect = document.getElementById("role");

    // При выборе роли подставляем демо-аккаунт, чтобы можно было проверить все панели.
    roleSelect?.addEventListener("change", () => {
        const demo = DEMO_ACCOUNTS[roleSelect.value];
        if (!demo) return;
        usernameInput.value = demo.username;
        passwordInput.value = demo.password;
    });

    form.addEventListener("submit", async (e) => {
        e.preventDefault();

        const username = usernameInput.value.trim();
        const password = passwordInput.value;

        try {
            const user = await window.ApiService.login(username, password);
            localStorage.setItem("currentUser", JSON.stringify(user));

            const page = ROLE_PAGES[user.role];
            if (!page) {
                throw new Error(`Неизвестная роль пользователя: ${user.role}`);
            }

            window.location.href = page;
        } catch (error) {
            alert(error.message);
        }
    });
})();
