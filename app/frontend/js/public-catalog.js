// Публичный каталог: гость может посмотреть доступные игры без авторизации.
// Для бронирования и личного кабинета нужно войти в систему.
let allGames = [];
let branches = [];

function escapeHtml(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function statusClass(status) {
    if (status === "Available") return "status-available";
    if (status === "Loaned") return "status-warning";
    return "status-unavailable";
}

function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
}

function closeModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    if (!document.querySelector(".modal-overlay.open")) {
        document.body.classList.remove("modal-open");
    }
}

function renderCatalog() {
    const grid = document.getElementById("gamesGrid");
    const summary = document.getElementById("catalogSummary");
    if (!grid) return;

    const query = (document.getElementById("searchInput")?.value || "").trim().toLowerCase();
    const genre = document.getElementById("genreFilter")?.value || "";
    const availableOnly = document.getElementById("availableOnly")?.checked || false;

    const filtered = allGames.filter((game) => {
        const matchesQuery = !query || game.title.toLowerCase().includes(query);
        const matchesGenre = !genre || game.genre === genre;
        const matchesAvailability = !availableOnly || game.status === "Available";
        return matchesQuery && matchesGenre && matchesAvailability;
    });

    if (summary) {
        summary.textContent = `Найдено игр: ${filtered.length} из ${allGames.length}`;
    }

    grid.innerHTML = "";

    if (filtered.length === 0) {
        grid.innerHTML = '<div class="empty-state">По выбранным параметрам игр не найдено.</div>';
        return;
    }

    filtered.forEach((game) => {
        const players = game.minPlayers === game.maxPlayers
            ? `${game.minPlayers}`
            : `${game.minPlayers}–${game.maxPlayers}`;

        const card = document.createElement("div");
        card.className = "game-card";
        card.innerHTML = `
            <div class="game-card-cover">
                <img class="game-cover-img" src="../images/game-cover.png" alt="" onerror="this.remove()">
                <span class="game-genre-badge">${escapeHtml(game.genre || "Настольная игра")}</span>
                <span class="game-cover-icon">🎲</span>
            </div>
            <div class="game-card-body">
                <div>
                    <div class="game-title">${escapeHtml(game.title)}</div>
                    <div class="game-meta">
                        <span>🆔 Копия ${game.id}</span>
                        <span>👥 ${players} игроков</span>
                        <span>⏱ ${game.durationMinutes} мин</span>
                    </div>
                    <div class="game-meta">
                        <span>🏢 ${escapeHtml(game.branchName)}</span>
                        <span>📦 ${escapeHtml(game.conditionText)}</span>
                    </div>
                    <p class="game-description">${escapeHtml(game.description || "Описание скоро появится.")}</p>
                </div>
                <div class="game-card-footer">
                    <span class="game-status ${statusClass(game.status)}">${escapeHtml(game.statusText)}</span>
                    <div class="card-actions">
                        <button type="button" class="btn btn-secondary btn-small" data-action="rules" data-id="${game.id}">
                            📖 Правила
                        </button>
                        <a class="btn btn-success btn-small" href="index.html">🎟 Войти</a>
                    </div>
                </div>
            </div>
        `;
        grid.appendChild(card);
    });
}

function openRules(game) {
    const title = document.getElementById("rulesTitle");
    const body = document.getElementById("rulesBody");
    if (!title || !body) return;

    title.textContent = `📖 ${game.title}`;

    const rulesText = game.rules
        ? escapeHtml(game.rules).replaceAll("\n", "<br>")
        : "Правила для этой игры пока не заполнены. Уточните у администратора филиала.";

    body.innerHTML = `
        <div class="rules-summary">
            <span><b>Жанр:</b> ${escapeHtml(game.genre || "—")}</span>
            <span><b>Игроки:</b> ${game.minPlayers}–${game.maxPlayers}</span>
            <span><b>Время:</b> ${game.durationMinutes} мин</span>
            <span><b>Филиал:</b> ${escapeHtml(game.branchName)}</span>
            <span><b>Состояние:</b> ${escapeHtml(game.conditionText)}</span>
        </div>
        <p class="rules-description">${escapeHtml(game.description || "")}</p>
        <h4>Как играть</h4>
        <p class="rules-text">${rulesText}</p>
    `;

    openModal("rulesModal");
}

function fillBranchOptions() {
    const filter = document.getElementById("branchFilter");
    if (!filter) return;
    const options = branches
        .map((branch) => `<option value="${branch.id}">${escapeHtml(branch.name)}</option>`)
        .join("");
    filter.innerHTML = '<option value="">Вся сеть</option>' + options;
}

async function loadCatalog() {
    const grid = document.getElementById("gamesGrid");
    if (!grid) return;

    const branchId = document.getElementById("branchFilter")?.value || null;

    try {
        allGames = await window.ApiService.getVisitorCatalog(branchId);

        const genreSelect = document.getElementById("genreFilter");
        if (genreSelect) {
            const currentGenre = genreSelect.value;
            const genres = [...new Set(allGames.map((game) => game.genre).filter(Boolean))].sort();
            genreSelect.innerHTML = '<option value="">Все жанры</option>' + genres
                .map((genre) => `<option value="${escapeHtml(genre)}">${escapeHtml(genre)}</option>`)
                .join("");
            genreSelect.value = genres.includes(currentGenre) ? currentGenre : "";
        }

        renderCatalog();
    } catch (error) {
        grid.innerHTML = `<div class="empty-state error-text">${escapeHtml(error.message)}</div>`;
        console.error(error);
    }
}

document.addEventListener("DOMContentLoaded", async () => {
    try {
        branches = await window.ApiService.getBranches();
        fillBranchOptions();
    } catch (error) {
        console.error(error);
    }

    await loadCatalog();

    document.getElementById("searchInput")?.addEventListener("input", renderCatalog);
    document.getElementById("genreFilter")?.addEventListener("change", renderCatalog);
    document.getElementById("availableOnly")?.addEventListener("change", renderCatalog);
    document.getElementById("branchFilter")?.addEventListener("change", loadCatalog);

    document.getElementById("gamesGrid")?.addEventListener("click", (event) => {
        const button = event.target.closest("button[data-action]");
        if (!button) return;

        const game = allGames.find((item) => item.id === Number(button.dataset.id));
        if (game) openRules(game);
    });

    document.querySelectorAll("[data-close]").forEach((button) => {
        button.addEventListener("click", () => closeModal(button.dataset.close));
    });

    document.querySelectorAll(".modal-overlay").forEach((overlay) => {
        overlay.addEventListener("click", (event) => {
            if (event.target === overlay) closeModal(overlay.id);
        });
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") closeModal("rulesModal");
    });
});
