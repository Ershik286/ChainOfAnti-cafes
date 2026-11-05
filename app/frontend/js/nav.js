// Единая навигация по ролям.
// Строит боковое меню на всех страницах, поэтому при переходе в каталог
// пункт «Расписание» и возврат в панель больше не пропадают.
(() => {
    const user = JSON.parse(localStorage.getItem("currentUser") || "null");
    const currentFile = window.location.pathname.split("/").pop() || "index.html";

    if (!user || !user.role) {
        window.location.href = "index.html";
        return;
    }

    const ROLE_LABELS = {
        visitor: "Посетитель",
        admin: "Администратор филиала",
        gamemaster: "Игромастер",
        manager: "Менеджер сети"
    };

    const PANEL_LINKS = {
        visitor: { href: "visitors.html", label: "📚 Каталог игр" },
        admin: { href: "admin.html", label: "🔄 Панель филиала" },
        gamemaster: { href: "gamemaster.html", label: "📅 Мои мероприятия" },
        manager: { href: "manager.html", label: "📊 Управление сетью" }
    };

    const NAVIGATION = {
        visitor: [
            { href: "visitors.html#myBookings", label: "🎟 Мои брони" },
            { href: "schedule.html", label: "🗓 Расписание" }
        ],
        admin: [
            { href: "admin.html#adminBookings", label: "🎟 Брони филиала" },
            { href: "visitors.html", label: "📚 Каталог игр" },
            { href: "schedule.html", label: "🗓 Расписание" }
        ],
        gamemaster: [
            { href: "gamemaster.html#expertise", label: "🧠 Моя экспертиза" },
            { href: "visitors.html", label: "📚 Каталог игр" },
            { href: "schedule.html", label: "🗓 Расписание сети" }
        ],
        manager: [
            { href: "manager.html#branchesSection", label: "🏢 Филиалы" },
            { href: "manager.html#purchasesSection", label: "📦 Закупки" },
            { href: "manager.html#catalogSection", label: "🗂 Каталог и перемещение" },
            { href: "visitors.html", label: "📚 Каталог игр" },
            { href: "schedule.html", label: "🗓 Расписание" }
        ]
    };

    const panel = PANEL_LINKS[user.role] || PANEL_LINKS.visitor;
    const items = NAVIGATION[user.role] || NAVIGATION.visitor;

    const userLabel = (() => {
        if (user.role === "visitor") return `Гость: ${user.username || user.name || "посетитель"}`;
        if (user.role === "admin") return `Администратор: ${user.branchName || "филиал"}`;
        if (user.role === "gamemaster") return `${user.username || user.name || "Игромастер"} (${user.branchName || "филиал"})`;
        if (user.role === "manager") return `${user.username || user.name || "Менеджер"} (вся сеть)`;
        return user.username || user.name || ROLE_LABELS[user.role] || "Пользователь";
    })();

    const sidebar = document.getElementById("appSidebar") || document.querySelector(".sidebar");
    if (!sidebar) return;

    function isActive(item) {
        const [path, hash] = item.href.split("#");
        if (path !== currentFile) return false;

        if (hash) {
            return window.location.hash === `#${hash}`;
        }

        // «Базовая» ссылка на страницу активна, только если не выбрана секция.
        return !window.location.hash;
    }

    function render() {
        const links = items.map((item) => {
            const active = isActive(item) ? " active" : "";
            return `<a href="${item.href}" class="${active.trim()}">${item.label}</a>`;
        }).join("");

        const panelActive = currentFile === panel.href && !window.location.hash ? " active" : "";

        sidebar.innerHTML = `
            <div class="brand">🎲 ${user.role === "manager" ? "Игротека Сеть" : "Игротека"}</div>
            <div class="user-info">${userLabel}</div>
            <div class="role-badge">${ROLE_LABELS[user.role] || "Пользователь"}</div>
            <nav>
                <a href="${panel.href}" class="panel-link${panelActive}">${panel.label}</a>
                <div class="nav-separator"></div>
                ${links}
                <div class="nav-separator"></div>
                <button type="button" class="nav-logout" id="logoutButton">🚪 Выйти</button>
            </nav>
        `;

        const logout = document.getElementById("logoutButton");
        logout?.addEventListener("click", () => {
            localStorage.removeItem("currentUser");
            window.location.href = "index.html";
        });
    }

    render();
    window.addEventListener("hashchange", render);
})();
