// Единая навигация по ролям.
// Пользователь может совмещать несколько ролей, поэтому меню собирается как
// объединение разделов всех его ролей: панели и пункты не теряются при переходах.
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

    const PANEL_LINKS = {
        visitor: { href: "visitors.html", label: "📚 Каталог игр" },
        admin: { href: "admin.html#branchPanel", label: "🔄 Панель филиала" },
        gamemaster: { href: "gamemaster.html#events", label: "📅 Мои мероприятия" },
        manager: { href: "manager.html", label: "📊 Управление сетью" }
    };

    const NAVIGATION = {
        visitor: [
            { href: "visitors.html#myBookings", label: "🎟 Мои брони" },
            { href: "visitors.html#gamemasters", label: "🧑‍🏫 Игромастеры" },
            { href: "visitors.html#support", label: "🛟 Техподдержка" },
            { href: "schedule.html", label: "🗓 Расписание" }
        ],
        admin: [
            { href: "admin.html#adminBookings", label: "🎟 Брони филиала" },
            { href: "visitors.html", label: "📚 Каталог игр" },
            { href: "schedule.html", label: "🗓 Расписание" }
        ],
        gamemaster: [
            { href: "visitors.html", label: "📚 Каталог игр" },
            { href: "schedule.html", label: "🗓 Расписание сети" }
        ],
        manager: [
            { href: "manager.html#branchesSection", label: "🏢 Филиалы" },
            { href: "manager.html#purchasesSection", label: "📦 Закупки" },
            { href: "manager.html#catalogSection", label: "🗂 Каталог и перемещение" },
            { href: "manager.html#supportSection", label: "🛟 Техподдержка" },
            { href: "visitors.html", label: "📚 Каталог игр" },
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

    const roleLabels = roles.map((role) => ROLE_LABELS[role] || role);
    const panels = ROLE_ORDER
        .filter((role) => roles.includes(role))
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

    function normalizeHash() {
        // На страницах с секциями пустой хэш считаем первой секцией,
        // чтобы базовая ссылка и секция не подсвечивались одновременно.
        if (currentFile === "admin.html") return window.location.hash || "#branchPanel";
        if (currentFile === "gamemaster.html") return window.location.hash || "#events";
        return window.location.hash;
    }

    function isActive(item) {
        const [path, hash] = item.href.split("#");
        if (path !== currentFile) return false;

        if (hash) {
            return normalizeHash() === `#${hash}`;
        }

        // «Базовая» ссылка на страницу активна, только если не выбрана секция.
        return !window.location.hash;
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
                ${panelLinks}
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
