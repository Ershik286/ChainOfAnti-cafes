// Панель администратора филиала: выдача, возврат, состояние и брони.
let currentUser = {};
let branchId = null;
let inventory = [];

function escapeHtml(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function formatDateTime(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" });
}

function statusClass(status) {
    if (status === "Available") return "status-available";
    if (status === "Loaned") return "status-warning";
    return "status-unavailable";
}

function conditionClass(condition) {
    if (condition === "Excellent") return "status-available";
    if (condition === "Good") return "status-neutral";
    if (condition === "Worn") return "status-warning";
    return "status-unavailable";
}

const CONDITION_LABELS = {
    Excellent: "Отличное",
    Good: "Хорошее",
    Worn: "Потрёпанное",
    Damaged: "Повреждено"
};

function renderStats(games) {
    document.getElementById("statTotal").textContent = games.length;
    document.getElementById("statAvailable").textContent = games.filter((game) => game.status === "Available").length;
    document.getElementById("statLoaned").textContent = games.filter((game) => game.status === "Loaned").length;
    document.getElementById("statMaintenance").textContent = games.filter((game) => game.status === "Maintenance").length;
}

function fillGameSelects(games) {
    const outSelect = document.getElementById("outGame");
    const inSelect = document.getElementById("inGame");

    const available = games.filter((game) => game.status === "Available");
    const loaned = games.filter((game) => game.status === "Loaned");

    if (outSelect) {
        outSelect.innerHTML = '<option value="">Выберите игру</option>' + available
            .map((game) => `<option value="${game.id}">${escapeHtml(game.title)} — ${escapeHtml(game.conditionText)}</option>`)
            .join("");
        if (available.length === 0) {
            outSelect.innerHTML = '<option value="">Нет доступных игр</option>';
        }
    }

    if (inSelect) {
        inSelect.innerHTML = '<option value="">Выберите игру</option>' + loaned
            .map((game) => `<option value="${game.id}">${escapeHtml(game.title)} — ${escapeHtml(game.currentLoanInfo || "у гостя")}</option>`)
            .join("");
        if (loaned.length === 0) {
            inSelect.innerHTML = '<option value="">Нет выданных игр</option>';
        }
    }
}

function renderInventory(games) {
    const tbody = document.getElementById("inventoryBody");
    if (!tbody) return;

    if (games.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7">В инвентаре филиала пока нет игр.</td></tr>';
        return;
    }

    tbody.innerHTML = games.map((game) => {
        const conditionOptions = Object.entries(CONDITION_LABELS)
            .map(([value, label]) => `<option value="${value}" ${game.condition === value ? "selected" : ""}>${label}</option>`)
            .join("");

        let action = "";
        if (game.status === "Maintenance") {
            action = `<button type="button" class="btn btn-success btn-small" data-action="unrepair" data-id="${game.id}">Вернуть в строй</button>`;
        } else if (game.status === "Available") {
            action = `<button type="button" class="btn btn-secondary btn-small" data-action="repair" data-id="${game.id}">В ремонт</button>`;
        } else {
            action = '<span class="muted-text">Ожидает возврата</span>';
        }

        return `
            <tr>
                <td><code>${game.id}</code></td>
                <td><b>${escapeHtml(game.title)}</b></td>
                <td>${escapeHtml(game.genre || "—")}</td>
                <td><span class="game-status ${statusClass(game.status)}">${escapeHtml(game.statusText)}</span></td>
                <td>
                    <span class="game-status ${conditionClass(game.condition)}">${escapeHtml(game.conditionText)}</span>
                    <select class="inline-select" data-condition="${game.id}" title="Изменить состояние">
                        ${conditionOptions}
                    </select>
                </td>
                <td>${escapeHtml(game.currentLoanInfo || "—")}</td>
                <td>${action}</td>
            </tr>
        `;
    }).join("");
}

async function loadInventory() {
    const tbody = document.getElementById("inventoryBody");
    if (!tbody) return;

    try {
        inventory = await window.ApiService.getAdminInventory(branchId);
        renderStats(inventory);
        fillGameSelects(inventory);
        renderInventory(inventory);
    } catch (error) {
        tbody.innerHTML = `<tr><td colspan="7" class="error-text">${escapeHtml(error.message)}</td></tr>`;
        console.error(error);
    }
}

async function loadBookings() {
    const tbody = document.getElementById("adminBookingsBody");
    if (!tbody) return;

    try {
        const bookings = await window.ApiService.getAdminBookings(branchId);

        if (bookings.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6">Активных броней пока нет.</td></tr>';
            return;
        }

        tbody.innerHTML = bookings.map((booking) => {
            const what = booking.bookingType === "Game"
                ? `🎲 ${escapeHtml(booking.gameTitle || "Игра")}`
                : "🪑 Стол";

            return `
                <tr>
                    <td><code>${booking.id}</code></td>
                    <td>${escapeHtml(booking.userName || "Гость")}</td>
                    <td>${what}</td>
                    <td>${formatDateTime(booking.startTime)} — ${formatDateTime(booking.endTime)}</td>
                    <td>${escapeHtml(booking.tableInfo || "—")}</td>
                    <td>
                        <button type="button" class="btn btn-success btn-small" data-complete="${booking.id}">
                            Завершить
                        </button>
                    </td>
                </tr>
            `;
        }).join("");
    } catch (error) {
        tbody.innerHTML = `<tr><td colspan="6" class="error-text">${escapeHtml(error.message)}</td></tr>`;
        console.error(error);
    }
}

function applySectionView() {
    const hash = window.location.hash || "#branchPanel";
    const showBookings = hash === "#adminBookings";

    const panel = document.getElementById("branchPanel");
    const bookings = document.getElementById("adminBookings");
    if (panel) panel.hidden = showBookings;
    if (bookings) bookings.hidden = !showBookings;
}

async function reloadAll() {
    await Promise.all([loadInventory(), loadBookings()]);
}

document.addEventListener("DOMContentLoaded", () => {
    currentUser = JSON.parse(localStorage.getItem("currentUser") || "{}");
    branchId = currentUser.branchId ?? null;

    const subtitle = document.getElementById("branchSubtitle");
    if (subtitle) {
        subtitle.textContent = `${currentUser.branchName || "Филиал"} · выдача, возврат и контроль состояния игровых копий.`;
    }

    applySectionView();
    window.addEventListener("hashchange", applySectionView);
    reloadAll();

    document.getElementById("refreshInventory")?.addEventListener("click", loadInventory);
    document.getElementById("refreshAdminBookings")?.addEventListener("click", loadBookings);

    document.getElementById("checkoutForm")?.addEventListener("submit", async (event) => {
        event.preventDefault();

        const gameId = Number(document.getElementById("outGame").value);
        const tableInfo = document.getElementById("outUser").value.trim();

        if (!gameId) {
            alert("Выберите игру для выдачи.");
            return;
        }

        try {
            const response = await window.ApiService.checkoutGame(gameId, tableInfo, branchId);
            alert(response.message);
            event.target.reset();
            await reloadAll();
        } catch (error) {
            alert(error.message);
        }
    });

    document.getElementById("returnForm")?.addEventListener("submit", async (event) => {
        event.preventDefault();

        const gameId = Number(document.getElementById("inGame").value);
        const condition = document.getElementById("condition").value;
        const isDamaged = condition === "Damaged";

        if (!gameId) {
            alert("Выберите игру для возврата.");
            return;
        }

        try {
            const response = await window.ApiService.returnGame(gameId, isDamaged, condition, branchId);
            alert(response.message);
            event.target.reset();
            await reloadAll();
        } catch (error) {
            alert(error.message);
        }
    });

    document.getElementById("inventoryBody")?.addEventListener("click", async (event) => {
        const button = event.target.closest("button[data-action]");
        if (!button) return;

        const gameId = Number(button.dataset.id);

        try {
            if (button.dataset.action === "repair") {
                await window.ApiService.setMaintenance(gameId, true);
            } else if (button.dataset.action === "unrepair") {
                await window.ApiService.setMaintenance(gameId, false);
            }
            await loadInventory();
        } catch (error) {
            alert(error.message);
        }
    });

    document.getElementById("inventoryBody")?.addEventListener("change", async (event) => {
        const select = event.target.closest("select[data-condition]");
        if (!select) return;

        try {
            await window.ApiService.setGameCondition(Number(select.dataset.condition), select.value);
            await loadInventory();
        } catch (error) {
            alert(error.message);
        }
    });

    document.getElementById("adminBookingsBody")?.addEventListener("click", async (event) => {
        const button = event.target.closest("button[data-complete]");
        if (!button) return;

        try {
            await window.ApiService.completeBooking(Number(button.dataset.complete));
            await loadBookings();
        } catch (error) {
            alert(error.message);
        }
    });
});
