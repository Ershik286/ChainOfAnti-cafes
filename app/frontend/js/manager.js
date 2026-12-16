// Дашборд менеджера сети: статистика, каталог, перемещения и закупки.
let branches = [];
let games = [];

function escapeHtml(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function formatMoney(value) {
    return Number(value || 0).toLocaleString("ru-RU", {
        style: "currency",
        currency: "RUB",
        maximumFractionDigits: 0
    });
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

function requestStatusClass(status) {
    if (status === "Completed") return "status-available";
    if (status === "Planned") return "status-warning";
    return "status-neutral";
}

function supportStatusClass(status) {
    if (status === "Resolved") return "status-available";
    if (status === "InProgress") return "status-warning";
    return "status-neutral";
}

function renderBranches(list) {
    const tbody = document.getElementById("branchesBody");
    if (!tbody) return;

    if (!list || list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7">Нет данных по филиалам.</td></tr>';
        return;
    }

    tbody.innerHTML = list.map((branch) => `
        <tr>
            <td><b>${escapeHtml(branch.branchName)}</b></td>
            <td>${branch.totalGames}</td>
            <td>${branch.availableGames}</td>
            <td>${branch.loanedGames}</td>
            <td>${branch.maintenanceGames}</td>
            <td>${branch.activeBookings}</td>
            <td>${branch.upcomingEvents}</td>
        </tr>
    `).join("");
}

function renderPopular(list) {
    const tbody = document.getElementById("popularBody");
    if (!tbody) return;

    if (!list || list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4">Нет данных.</td></tr>';
        return;
    }

    tbody.innerHTML = list.map((game) => `
        <tr>
            <td><b>${escapeHtml(game.gameTitle)}</b></td>
            <td>${escapeHtml(game.statusText)}</td>
            <td>${escapeHtml(game.conditionText)}</td>
            <td>
                <span class="game-status ${game.isAvailableGlobally ? "status-available" : "status-unavailable"}">
                    ${game.isAvailableGlobally ? "В каталоге" : "Скрыта"}
                </span>
            </td>
        </tr>
    `).join("");
}

function renderCatalog() {
    const tbody = document.getElementById("managerCatalogBody");
    if (!tbody) return;

    if (games.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8">В каталоге пока нет игр.</td></tr>';
        return;
    }

    tbody.innerHTML = games.map((game) => {
        const otherBranches = branches.filter((branch) => branch.id !== game.branchId);
        const transferOptions = otherBranches
            .map((branch) => `<option value="${branch.id}">${escapeHtml(branch.name)}</option>`)
            .join("");

        const transferDisabled = game.status === "Loaned" || otherBranches.length === 0;

        return `
            <tr>
                <td><code>${game.id}</code></td>
                <td><b>${escapeHtml(game.title)}</b></td>
                <td>${escapeHtml(game.branchName)}</td>
                <td>${escapeHtml(game.genre || "—")}</td>
                <td><span class="game-status ${statusClass(game.status)}">${escapeHtml(game.statusText)}</span></td>
                <td><span class="game-status ${conditionClass(game.condition)}">${escapeHtml(game.conditionText)}</span></td>
                <td>
                    <span class="game-status ${game.availableGlobal ? "status-available" : "status-unavailable"}">
                        ${game.availableGlobal ? "В каталоге" : "Скрыта"}
                    </span>
                    <button type="button" class="btn ${game.availableGlobal ? "btn-danger" : "btn-success"} btn-small"
                            data-toggle="${game.id}" data-target-available="${!game.availableGlobal}">
                        ${game.availableGlobal ? "Скрыть" : "Включить"}
                    </button>
                </td>
                <td>
                    <div class="transfer-controls">
                        <select data-transfer-target="${game.id}" ${transferDisabled ? "disabled" : ""}>
                            <option value="">Куда</option>
                            ${transferOptions}
                        </select>
                        <button type="button" class="btn btn-small" data-transfer="${game.id}" ${transferDisabled ? "disabled" : ""}>
                            Переместить
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join("");
}

function setText(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
}

async function loadStats() {
    const tbody = document.getElementById("branchesBody");
    const hasStatCards = document.getElementById("totalGames") || document.getElementById("plannedRequests");
    const hasPopular = document.getElementById("popularBody");
    if (!tbody && !hasStatCards && !hasPopular) return;

    try {
        const stats = await window.ApiService.getManagerStats();

        setText("totalGames", stats.totalGames);
        setText("activeLoans", stats.activeLoans);
        setText("maintenance", stats.maintenance);
        setText("activeBookings", stats.activeBookings);
        setText("plannedRequests", stats.plannedRequests);

        renderBranches(stats.branches);
        renderPopular(stats.popularGames);
    } catch (error) {
        console.error(error);
        if (tbody) tbody.innerHTML = `<tr><td colspan="7" class="error-text">${escapeHtml(error.message)}</td></tr>`;
    }
}

async function loadCatalog() {
    const tbody = document.getElementById("managerCatalogBody");
    if (!tbody) return;

    try {
        games = await window.ApiService.getAllGames();
        renderCatalog();
    } catch (error) {
        tbody.innerHTML = `<tr><td colspan="8" class="error-text">${escapeHtml(error.message)}</td></tr>`;
        console.error(error);
    }
}

async function loadRequests() {
    const tbody = document.getElementById("requestsBody");
    if (!tbody) return;

    try {
        const requests = await window.ApiService.getInventoryRequests();

        if (requests.length === 0) {
            tbody.innerHTML = '<tr><td colspan="9">Заявок пока нет.</td></tr>';
            return;
        }

        tbody.innerHTML = requests.map((request) => {
            let actions = "—";

            if (request.status === "Planned") {
                const completeButton = request.requestType === "Purchase"
                    ? `<button type="button" class="btn btn-success btn-small" data-complete-purchase="${request.id}">Выполнить</button>`
                    : "";
                actions = `
                    ${completeButton}
                    <button type="button" class="btn btn-danger btn-small" data-cancel-request="${request.id}">Отменить</button>
                `;
            }

            return `
                <tr>
                    <td><code>${request.id}</code></td>
                    <td>${escapeHtml(request.requestTypeText)}</td>
                    <td><b>${escapeHtml(request.title)}</b></td>
                    <td>${escapeHtml(request.fromBranchName || "—")}</td>
                    <td>${escapeHtml(request.toBranchName || "—")}</td>
                    <td>${request.quantity}</td>
                    <td>${formatMoney(request.amount)}</td>
                    <td><span class="game-status ${requestStatusClass(request.status)}">${escapeHtml(request.statusText)}</span></td>
                    <td>${actions}</td>
                </tr>
            `;
        }).join("");
    } catch (error) {
        tbody.innerHTML = `<tr><td colspan="9" class="error-text">${escapeHtml(error.message)}</td></tr>`;
        console.error(error);
    }
}

async function loadSupport() {
    const tbody = document.getElementById("supportBody");
    if (!tbody) return;

    try {
        const requests = await window.ApiService.getSupportRequests();

        if (requests.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7">Обращений пока нет.</td></tr>';
            return;
        }

        tbody.innerHTML = requests.map((request) => {
            const action = request.status === "Resolved"
                ? `<span class="muted-text">${escapeHtml(request.answer || "—")}</span>`
                : `<button type="button" class="btn btn-success btn-small" data-answer-support="${request.id}">Ответить</button>`;

            return `
                <tr>
                    <td><code>${request.id}</code></td>
                    <td>${escapeHtml(request.userName || "—")}</td>
                    <td><b>${escapeHtml(request.subject)}</b></td>
                    <td class="support-message-cell">${escapeHtml(request.message)}</td>
                    <td>${formatDateTime(request.createdAt)}</td>
                    <td><span class="game-status ${supportStatusClass(request.status)}">${escapeHtml(request.statusText)}</span></td>
                    <td>${action}</td>
                </tr>
            `;
        }).join("");
    } catch (error) {
        tbody.innerHTML = `<tr><td colspan="7" class="error-text">${escapeHtml(error.message)}</td></tr>`;
        console.error(error);
    }
}

async function reloadAll() {
    await Promise.all([loadStats(), loadCatalog(), loadRequests(), loadSupport()]);
}

document.addEventListener("DOMContentLoaded", async () => {
    try {
        branches = await window.ApiService.getBranches();

        const purchaseBranch = document.getElementById("purchaseBranch");
        if (purchaseBranch) {
            purchaseBranch.innerHTML = '<option value="">Выберите филиал</option>' + branches
                .map((branch) => `<option value="${branch.id}">${escapeHtml(branch.name)}</option>`)
                .join("");
        }
    } catch (error) {
        console.error(error);
    }

    await reloadAll();

    document.getElementById("refreshManager")?.addEventListener("click", reloadAll);
    document.getElementById("refreshSupport")?.addEventListener("click", loadSupport);

    document.getElementById("supportBody")?.addEventListener("click", async (event) => {
        const button = event.target.closest("button[data-answer-support]");
        if (!button) return;

        const answer = prompt("Введите ответ посетителю:");
        if (!answer || !answer.trim()) return;

        try {
            await window.ApiService.answerSupportRequest(Number(button.dataset.answerSupport), answer.trim());
            await loadSupport();
        } catch (error) {
            alert(error.message);
        }
    });

    document.getElementById("catalogSection")?.addEventListener("click", async (event) => {
        const toggle = event.target.closest("button[data-toggle]");
        const transfer = event.target.closest("button[data-transfer]");

        try {
            if (toggle) {
                const targetAvailable = toggle.dataset.targetAvailable === "true";
                await window.ApiService.toggleAvailability(Number(toggle.dataset.toggle), targetAvailable);
                await Promise.all([loadCatalog(), loadStats()]);
                return;
            }

            if (transfer) {
                const gameId = Number(transfer.dataset.transfer);
                const select = document.querySelector(`select[data-transfer-target="${gameId}"]`);
                const toBranchId = Number(select?.value || 0);

                if (!toBranchId) {
                    alert("Выберите филиал назначения.");
                    return;
                }

                if (!confirm("Переместить эту копию в выбранный филиал?")) return;

                await window.ApiService.transferGame(gameId, toBranchId);
                await reloadAll();
            }
        } catch (error) {
            alert(error.message);
        }
    });

    document.getElementById("purchaseForm")?.addEventListener("submit", async (event) => {
        event.preventDefault();

        const title = document.getElementById("purchaseTitle").value.trim();
        const branchId = Number(document.getElementById("purchaseBranch").value);
        const quantity = Number(document.getElementById("purchaseQuantity").value);
        const amount = Number(document.getElementById("purchaseAmount").value);
        const notes = document.getElementById("purchaseNotes").value.trim();

        if (!title || !branchId) {
            alert("Укажите название игры и филиал назначения.");
            return;
        }

        try {
            const response = await window.ApiService.createPurchase({ title, branchId, quantity, amount, notes });
            alert(response.message);
            event.target.reset();
            document.getElementById("purchaseQuantity").value = "1";
            document.getElementById("purchaseAmount").value = "0";
            await reloadAll();
        } catch (error) {
            alert(error.message);
        }
    });

    document.getElementById("requestsBody")?.addEventListener("click", async (event) => {
        const complete = event.target.closest("button[data-complete-purchase]");
        const cancel = event.target.closest("button[data-cancel-request]");

        try {
            if (complete) {
                await window.ApiService.completePurchase(Number(complete.dataset.completePurchase));
                await reloadAll();
                return;
            }

            if (cancel) {
                if (!confirm("Отменить эту заявку?")) return;
                await window.ApiService.cancelRequest(Number(cancel.dataset.cancelRequest));
                await reloadAll();
            }
        } catch (error) {
            alert(error.message);
        }
    });
});
