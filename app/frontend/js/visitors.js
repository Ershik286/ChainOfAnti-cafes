// Каталог посетителя: поиск, фильтры, правила игры, бронирование игры и стола.
let allGames = [];
let branches = [];
let currentUser = {};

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

function formatMoney(value) {
    return Number(value || 0).toLocaleString("ru-RU", {
        style: "currency",
        currency: "RUB",
        maximumFractionDigits: 0
    });
}

function toLocalInputValue(date) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function statusClass(status) {
    if (status === "Available") return "status-available";
    if (status === "Loaned") return "status-warning";
    return "status-unavailable";
}

function bookingStatusClass(status) {
    if (status === "Active") return "status-available";
    if (status === "Completed") return "status-neutral";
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

function closeAllModals() {
    document.querySelectorAll(".modal-overlay.open").forEach((modal) => closeModal(modal.id));
}

function renderCatalog() {
    const grid = document.getElementById("gamesGrid");
    const summary = document.getElementById("catalogSummary");
    if (!grid) return;

    // На странице персонала каталог работает только для просмотра (data-can-book="false").
    const canBook = document.body.dataset.canBook !== "false";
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
        const isMaintenance = game.status === "Maintenance";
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
                        ${canBook ? `
                        <button type="button" class="btn btn-success btn-small" data-action="book-game" data-id="${game.id}" ${isMaintenance ? "disabled" : ""}>
                            🎟 Забронировать
                        </button>` : ""}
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

function populateGameOptions() {
    const select = document.getElementById("bookingGame");
    if (!select) return;

    const availableGames = allGames.filter((game) => game.status !== "Maintenance");
    select.innerHTML = '<option value="">Выберите игру</option>' + availableGames
        .map((game) => `<option value="${game.id}" data-branch="${game.branchId ?? ""}">${escapeHtml(game.title)} — ${escapeHtml(game.branchName)}</option>`)
        .join("");
}

function fillBranchOptions() {
    const options = branches.map((branch) => `<option value="${branch.id}">${escapeHtml(branch.name)}</option>`).join("");

    const filter = document.getElementById("branchFilter");
    if (filter) filter.innerHTML = '<option value="">Вся сеть</option>' + options;

    const booking = document.getElementById("bookingBranch");
    if (booking) booking.innerHTML = '<option value="">Выберите филиал</option>' + options;
}

function updateBookingTypeVisibility() {
    const type = document.getElementById("bookingType")?.value || "Game";
    const gameGroup = document.getElementById("bookingGameGroup");
    const gameSelect = document.getElementById("bookingGame");
    const tableInfo = document.getElementById("bookingTableInfo");

    if (gameGroup) gameGroup.style.display = type === "Game" ? "" : "none";
    if (gameSelect) gameSelect.required = type === "Game";
    if (tableInfo) {
        tableInfo.placeholder = type === "Game" ? "Например, Стол №5 (необязательно)" : "Например, Стол №5";
    }
}

function openBooking(options = {}) {
    if (document.body.dataset.canBook === "false") return;
    const form = document.getElementById("bookingForm");
    const typeSelect = document.getElementById("bookingType");
    const branchSelect = document.getElementById("bookingBranch");
    const gameSelect = document.getElementById("bookingGame");
    const title = document.getElementById("bookingModalTitle");

    form?.reset();
    populateGameOptions();

    const type = options.type === "Table" ? "Table" : "Game";
    if (typeSelect) typeSelect.value = type;
    if (title) title.textContent = type === "Game" ? "Бронирование игры" : "Бронирование стола";

    const now = new Date();
    now.setMinutes(now.getMinutes() + (30 - (now.getMinutes() % 30)) % 30);
    const end = new Date(now.getTime() + 2 * 60 * 60 * 1000);

    const startInput = document.getElementById("bookingStart");
    const endInput = document.getElementById("bookingEnd");
    if (startInput) startInput.value = toLocalInputValue(now);
    if (endInput) endInput.value = toLocalInputValue(end);

    if (type === "Game" && options.gameId && gameSelect) {
        gameSelect.value = String(options.gameId);
        const selected = gameSelect.selectedOptions[0];
        if (branchSelect) branchSelect.value = selected?.dataset.branch || options.branchId || "";
    } else if (branchSelect) {
        branchSelect.value = options.branchId || currentUser.branchId || branches[0]?.id || "";
    }

    updateBookingTypeVisibility();
    openModal("bookingModal");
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

async function loadBookings() {
    const tbody = document.getElementById("bookingsBody");
    if (!tbody) return;

    if (!currentUser.id) {
        tbody.innerHTML = '<tr><td colspan="8">Войдите, чтобы увидеть свои брони.</td></tr>';
        return;
    }

    try {
        const bookings = await window.ApiService.getBookings(currentUser.id);
        bookings.sort((a, b) => new Date(b.startTime) - new Date(a.startTime));

        if (bookings.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8">У вас пока нет броней. Выберите игру или стол в каталоге.</td></tr>';
            return;
        }

        tbody.innerHTML = bookings.map((booking) => {
            const what = booking.bookingType === "Game"
                ? `🎲 ${escapeHtml(booking.gameTitle || "Игра")}`
                : "🪑 Стол для игры";

            const action = booking.status === "Active"
                ? `<button type="button" class="btn btn-danger btn-small" data-cancel="${booking.id}">Отменить</button>`
                : "—";

            let payment;
            if (booking.bookingType !== "Game") {
                payment = '<span class="muted-text">Оплата на месте</span>';
            } else if (booking.isPaid) {
                payment = '<span class="game-status status-available">Оплачено</span>';
            } else if (booking.status !== "Active") {
                payment = '<span class="muted-text">—</span>';
            } else {
                payment = `
                    <div class="payment-cell">
                        <span class="game-status status-warning">Не оплачено</span>
                        <span class="muted-text">${formatMoney(booking.amount)}</span>
                        <button type="button" class="btn btn-success btn-small" data-pay="${booking.id}" data-amount="${booking.amount}">
                            💳 Оплатить
                        </button>
                    </div>
                `;
            }

            return `
                <tr>
                    <td><code>${booking.id}</code></td>
                    <td>${what}</td>
                    <td>${escapeHtml(booking.branchName)}</td>
                    <td>${formatDateTime(booking.startTime)} — ${formatDateTime(booking.endTime)}</td>
                    <td>${escapeHtml(booking.tableInfo || "—")}</td>
                    <td><span class="game-status ${bookingStatusClass(booking.status)}">${escapeHtml(booking.statusText)}</span></td>
                    <td>${payment}</td>
                    <td>${action}</td>
                </tr>
            `;
        }).join("");
    } catch (error) {
        tbody.innerHTML = `<tr><td colspan="8" class="error-text">${escapeHtml(error.message)}</td></tr>`;
        console.error(error);
    }
}

function supportStatusClass(status) {
    if (status === "Resolved") return "status-available";
    if (status === "InProgress") return "status-warning";
    return "status-neutral";
}

function getInitials(name) {
    const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "?";
    return parts.slice(0, 2).map((part) => part[0].toUpperCase()).join("");
}

async function loadGamemasters() {
    const container = document.getElementById("gamemasterCards");
    if (!container) return;

    try {
        const masters = await window.ApiService.getGamemasters();

        if (!masters.length) {
            container.innerHTML = '<div class="empty-state">В сети пока нет игромастеров.</div>';
            return;
        }

        container.innerHTML = masters.map((master) => {
            const phone = master.phone
                ? `<a class="contact-phone" href="tel:${escapeHtml(master.phone.replace(/[^\d+]/g, ""))}">📞 ${escapeHtml(master.phone)}</a>`
                : '<span class="muted-text">Телефон не указан</span>';

            return `
                <div class="contact-card">
                    <div class="contact-avatar">${escapeHtml(getInitials(master.name))}</div>
                    <div>
                        <div class="contact-name">${escapeHtml(master.name)}</div>
                        <div class="contact-branch">${escapeHtml(master.branchName)}</div>
                        ${phone}
                    </div>
                </div>
            `;
        }).join("");
    } catch (error) {
        container.innerHTML = `<div class="empty-state error-text">${escapeHtml(error.message)}</div>`;
        console.error(error);
    }
}

async function loadSupport() {
    const container = document.getElementById("supportList");
    if (!container) return;

    if (!currentUser.id) {
        container.innerHTML = '<div class="empty-state">Войдите, чтобы отправлять обращения.</div>';
        return;
    }

    try {
        const requests = await window.ApiService.getMySupportRequests(currentUser.id);

        if (!requests.length) {
            container.innerHTML = '<div class="empty-state">Обращений пока нет. Опишите проблему в форме слева.</div>';
            return;
        }

        container.innerHTML = requests.map((request) => `
            <div class="support-item">
                <div class="support-item-header">
                    <span class="support-item-subject">${escapeHtml(request.subject)}</span>
                    <span class="game-status ${supportStatusClass(request.status)}">${escapeHtml(request.statusText)}</span>
                </div>
                <div class="support-item-date">${formatDateTime(request.createdAt)}</div>
                <div class="support-item-message">${escapeHtml(request.message)}</div>
                ${request.answer ? `
                    <div class="support-item-answer">
                        <b>Ответ техподдержки:</b><br>${escapeHtml(request.answer)}
                    </div>` : ""}
            </div>
        `).join("");
    } catch (error) {
        container.innerHTML = `<div class="empty-state error-text">${escapeHtml(error.message)}</div>`;
        console.error(error);
    }
}

async function loadEventMessages() {
    const container = document.getElementById("eventMessageList");
    if (!container) return;

    if (!currentUser.id) {
        container.innerHTML = '<div class="empty-state">Войдите, чтобы получать сообщения о мероприятиях.</div>';
        return;
    }

    try {
        const messages = await window.ApiService.getMyEventMessages(currentUser.id);

        if (!messages.length) {
            container.innerHTML = '<div class="empty-state">Сообщений о мероприятиях пока нет. Запишитесь на мероприятие — игромастер пришлёт подробности.</div>';
            return;
        }

        container.innerHTML = messages.map((item) => `
            <div class="support-item">
                <div class="support-item-header">
                    <span class="support-item-subject">✉️ ${escapeHtml(item.eventTitle)}</span>
                    <span class="game-status status-neutral">${formatDateTime(item.eventTime)}</span>
                </div>
                <div class="support-item-date">От ${escapeHtml(item.senderName)} · ${formatDateTime(item.createdAt)}</div>
                <div class="support-item-message">${escapeHtml(item.text)}</div>
            </div>
        `).join("");
    } catch (error) {
        container.innerHTML = `<div class="empty-state error-text">${escapeHtml(error.message)}</div>`;
        console.error(error);
    }
}

async function initPage() {
    currentUser = JSON.parse(localStorage.getItem("currentUser") || "{}");

    try {
        branches = await window.ApiService.getBranches();
        fillBranchOptions();
    } catch (error) {
        console.error(error);
    }

    await loadCatalog();
    await loadBookings();
    await loadGamemasters();
    await loadSupport();
    await loadEventMessages();
}

document.addEventListener("DOMContentLoaded", () => {
    initPage();

    document.getElementById("searchInput")?.addEventListener("input", renderCatalog);
    document.getElementById("genreFilter")?.addEventListener("change", renderCatalog);
    document.getElementById("availableOnly")?.addEventListener("change", renderCatalog);
    document.getElementById("branchFilter")?.addEventListener("change", loadCatalog);

    document.getElementById("bookTableButton")?.addEventListener("click", () => openBooking({ type: "Table" }));
    document.getElementById("refreshBookings")?.addEventListener("click", loadBookings);
    document.getElementById("refreshGamemasters")?.addEventListener("click", loadGamemasters);
    document.getElementById("refreshSupport")?.addEventListener("click", loadSupport);
    document.getElementById("refreshEventMessages")?.addEventListener("click", loadEventMessages);

    document.getElementById("supportForm")?.addEventListener("submit", async (event) => {
        event.preventDefault();

        const subject = document.getElementById("supportSubject").value.trim();
        const message = document.getElementById("supportMessage").value.trim();

        if (!subject || !message) {
            alert("Укажите тему и описание обращения.");
            return;
        }

        if (!currentUser.id) {
            alert("Войдите, чтобы отправить обращение в техподдержку.");
            return;
        }

        try {
            const response = await window.ApiService.createSupportRequest(currentUser.id, subject, message);
            event.target.reset();
            await loadSupport();
            alert(response.message || "Обращение отправлено.");
            document.getElementById("support")?.scrollIntoView({ behavior: "smooth" });
        } catch (error) {
            alert(error.message);
        }
    });

    document.getElementById("gamesGrid")?.addEventListener("click", (event) => {
        const button = event.target.closest("button[data-action]");
        if (!button) return;

        const game = allGames.find((item) => item.id === Number(button.dataset.id));
        if (!game) return;

        if (button.dataset.action === "rules") {
            openRules(game);
        }

        if (button.dataset.action === "book-game" && document.body.dataset.canBook !== "false") {
            openBooking({ type: "Game", gameId: game.id, branchId: game.branchId });
        }
    });

    document.getElementById("bookingsBody")?.addEventListener("click", async (event) => {
        const payButton = event.target.closest("button[data-pay]");
        if (payButton) {
            const amountText = Number(payButton.dataset.amount || 0);
            const amountLabel = formatMoney(amountText);

            if (!confirm(`Оплатить бронь на сумму ${amountLabel}?`)) return;

            payButton.disabled = true;
            try {
                const response = await window.ApiService.payBooking(Number(payButton.dataset.pay), currentUser.id);
                await loadBookings();
                alert(response.message || "Бронь оплачена.");
            } catch (error) {
                payButton.disabled = false;
                alert(error.message);
            }
            return;
        }

        const button = event.target.closest("button[data-cancel]");
        if (!button) return;

        if (!confirm("Отменить эту бронь?")) return;

        try {
            await window.ApiService.cancelBooking(Number(button.dataset.cancel), currentUser.id);
            await loadBookings();
        } catch (error) {
            alert(error.message);
        }
    });

    document.getElementById("bookingType")?.addEventListener("change", updateBookingTypeVisibility);

    document.getElementById("bookingGame")?.addEventListener("change", (event) => {
        const branchId = event.target.selectedOptions[0]?.dataset.branch;
        const branchSelect = document.getElementById("bookingBranch");
        if (branchId && branchSelect) {
            branchSelect.value = branchId;
        }
    });

    document.getElementById("bookingForm")?.addEventListener("submit", async (event) => {
        event.preventDefault();

        const type = document.getElementById("bookingType").value;
        const gameId = type === "Game" ? Number(document.getElementById("bookingGame").value) : null;
        const branchId = Number(document.getElementById("bookingBranch").value);
        const tableInfo = document.getElementById("bookingTableInfo").value.trim();
        const comment = document.getElementById("bookingComment").value.trim();
        const startValue = document.getElementById("bookingStart").value;
        const endValue = document.getElementById("bookingEnd").value;

        if (type === "Game" && !gameId) {
            alert("Выберите игру для бронирования.");
            return;
        }

        if (!branchId) {
            alert("Выберите филиал.");
            return;
        }

        if (type === "Table" && !tableInfo) {
            alert("Укажите номер стола или место.");
            return;
        }

        if (!startValue || !endValue) {
            alert("Укажите время начала и окончания.");
            return;
        }

        const start = new Date(startValue);
        const end = new Date(endValue);

        if (end <= start) {
            alert("Время окончания должно быть позже времени начала.");
            return;
        }

        try {
            const response = await window.ApiService.createBooking({
                userId: currentUser.id,
                type,
                gameId,
                branchId,
                startTime: start.toISOString(),
                endTime: end.toISOString(),
                tableInfo: tableInfo || null,
                comment: comment || null
            });

            closeModal("bookingModal");
            await loadBookings();
            alert(response.message || "Бронь создана.");
            document.getElementById("myBookings")?.scrollIntoView({ behavior: "smooth" });
        } catch (error) {
            alert(error.message);
        }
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
        if (event.key === "Escape") closeAllModals();
    });
});
