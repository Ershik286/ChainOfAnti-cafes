// Единая навигация по ролям.
// Пользователь может совмещать несколько ролей, поэтому меню собирается как
// объединение разделов всех его ролей: панели и пункты не теряются при переходах.
// Каждый раздел интерфейса — отдельная HTML-страница (без hash-переключений).
(() => {
    const user = JSON.parse(localStorage.getItem("currentUser") || "null");
    const currentFile = window.location.pathname.split("/").pop() || "index.html";

    // Приоритет определяет, какая панель открывается первой после входа.
    const ROLE_ORDER = ["manager", "admin", "gamemaster", "visitor"];

    const ROLE_LABELS = {
        visitor: "Посетитель",
        admin: "Администратор филиала",
        gamemaster: "Игромастер",
        manager: "Менеджер сети"
    };

    // Стартовые страницы ролей (используются и для перенаправления при нехватке прав).
    const ROLE_PAGES = {
        manager: "manager-filials.html",
        admin: "admin.html",
        gamemaster: "gamemaster.html",
        visitor: "visitors.html"
    };

    // Главная (панель) роли. У менеджера сети отдельной вкладки «Управление сетью» нет:
    // он сразу работает с отдельными страницами (филиалы, закупки, каталог, поддержка).
    const PANEL_LINKS = {
        visitor: { href: "visitors.html", label: "📚 Каталог игр" },
        admin: { href: "admin.html", label: "🔄 Панель филиала" },
        gamemaster: { href: "gamemaster.html", label: "📅 Мои мероприятия" }
    };

    // Для персонала каталог только для просмотра: без бронирования игр и столов.
    const STAFF_CATALOG = { href: "staff-catalog.html", label: "📖 Каталог (просмотр)" };

    const NAVIGATION = {
        visitor: [
            { href: "visitors-bookings.html", label: "🎟 Мои брони" },
            { href: "visitors-gamemasters.html", label: "🧑‍🏫 Игромастеры" },
            { href: "visitors-support.html", label: "🛟 Техподдержка" },
            { href: "visitors-messages.html", label: "✉️ Сообщения о мероприятиях" },
            { href: "schedule.html", label: "🗓 Расписание" }
        ],
        admin: [
            { href: "admin-bookings.html", label: "🎟 Брони филиала" },
            STAFF_CATALOG,
            { href: "schedule.html", label: "🗓 Расписание" }
        ],
        gamemaster: [
            { href: "gamemaster-booking.html", label: "🪑 Бронь столика" },
            { href: "gamemaster-messages.html", label: "✉️ Сообщение участнику" },
            { href: "gamemaster-expertise.html", label: "🧠 Моя экспертиза" },
            STAFF_CATALOG,
            { href: "schedule.html", label: "🗓 Расписание сети" }
        ],
        manager: [
            { href: "manager-filials.html", label: "🏢 Филиалы" },
            { href: "manager-purchases.html", label: "📦 Закупки" },
            { href: "manager-catalog.html", label: "🗂 Каталог и перемещение" },
            { href: "manager-support.html", label: "🛟 Техподдержка" },
            STAFF_CATALOG,
            { href: "schedule.html", label: "🗓 Расписание" }
        ]
    };

    // Поддерживаем и новый формат (roles), и старые записи в localStorage (role).
    const roles = (() => {
        const raw = Array.isArray(user?.roles) && user.roles.length
            ? user.roles
            : (user?.role ? [user.role] : []);
        const unique = [...new Set(raw.filter(Boolean))];
        const primary = ROLE_ORDER.find((role) => unique.includes(role)) || unique[0];
        return primary ? [primary, ...unique.filter((role) => role !== primary)] : [];
    })();

    if (!user || roles.length === 0) {
        window.location.href = "index.html";
        return;
    }

    // Проверка доступа к странице: <body data-allow-roles="admin,gamemaster">.
    // Если у пользователя нет ни одной из разрешённых ролей — отправляем на его страницу.
    const allowRoles = (document.body?.dataset.allowRoles || "")
        .split(",")
        .map((role) => role.trim())
        .filter(Boolean);
    if (allowRoles.length && !roles.some((role) => allowRoles.includes(role))) {
        const home = ROLE_PAGES[roles[0]];
        window.location.replace(home || "index.html");
        return;
    }

    const roleLabels = roles.map((role) => ROLE_LABELS[role] || role);
    const panels = ROLE_ORDER
        .filter((role) => roles.includes(role) && PANEL_LINKS[role])
        .map((role) => PANEL_LINKS[role]);

    // Объединяем пункты всех ролей и убираем повторные ссылки.
    const items = [];
    const seenLinks = new Set();
    ROLE_ORDER.forEach((role) => {
        if (!roles.includes(role)) return;
        (NAVIGATION[role] || []).forEach((item) => {
            if (seenLinks.has(item.href)) return;
            seenLinks.add(item.href);
            items.push(item);
        });
    });

    const branchNote = user.branchName && user.branchName !== "Вся сеть"
        ? ` (${user.branchName})`
        : "";
    const userLabel = `${user.username || user.name || "пользователь"} — ${roleLabels.join(" · ")}${branchNote}`;

    const sidebar = document.getElementById("appSidebar") || document.querySelector(".sidebar");
    if (!sidebar) return;

    function isActive(item) {
        return item.href.split("#")[0] === currentFile;
    }

    function render() {
        const links = items.map((item) => {
            const active = isActive(item) ? " active" : "";
            return `<a href="${item.href}" class="${active.trim()}">${item.label}</a>`;
        }).join("");

        const panelLinks = panels.map((panel) => {
            const active = isActive(panel) ? " active" : "";
            return `<a href="${panel.href}" class="panel-link${active}">${panel.label}</a>`;
        }).join("");

        sidebar.innerHTML = `
            <div class="brand">
                <img src="../images/logo.png" alt="Логотип" class="brand-logo" onerror="this.style.display='none'">
                <span>🎲 ${roles.includes("manager") ? "Игротека Сеть" : "Игротека"}</span>
            </div>
            <div class="user-info">${userLabel}</div>
            <div class="role-badge">${roleLabels.join(" · ")}</div>
            <nav>
                ${panelLinks ? panelLinks + '<div class="nav-separator"></div>' : ""}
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
})();
