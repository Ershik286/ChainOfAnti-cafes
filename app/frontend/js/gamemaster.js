// Панель игромастера: расписание мероприятий и экспертиза по играм.
let currentUser = {};
let branchId = null;
let expertiseGames = [];
let allGamesCache = [];

function escapeHtml(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function formatEventDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleString("ru-RU", {
            weekday: "short",
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
}

function isPast(value) {
    const date = new Date(value);
    return !Number.isNaN(date.getTime()) && date.getTime() < Date.now();
}

// Одна игра = одно название. Физические копии из филиалов не должны
// дублировать друг друга в списках выбора.
function uniqueByTitle(games) {
    const seen = new Set();

    return games
        .slice()
        .sort((a, b) => a.id - b.id)
        .filter((game) => {
            const key = String(game.title).trim().toLowerCase();
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });
}

function titleKey(game) {
    return String(game.title).trim().toLowerCase();
}

async function loadGameOptions() {
    const select = document.getElementById("evGame");
    if (!select) return;

    try {
        let games = await window.ApiService.getAllGames(branchId);
        if (!games.length) {
            games = await window.ApiService.getAllGames();
        }
        games = uniqueByTitle(games);

        select.innerHTML = '<option value="">Выберите игру</option>' + games
            .map((game) => `<option value="${game.id}">${escapeHtml(game.title)}</option>`)
            .join("");

        if (games.length === 0) {
            select.innerHTML = '<option value="">Нет доступных игр</option>';
        }
    } catch (error) {
        select.innerHTML = `<option value="">${escapeHtml(error.message)}</option>`;
        console.error(error);
    }
}

async function loadEvents() {
    const container = document.getElementById("eventList");
    if (!container) return;

    try {
        const events = await window.ApiService.getEvents(branchId);
        container.innerHTML = "";

        if (events.length === 0) {
            container.innerHTML = '<div class="empty-state">Пока нет запланированных мероприятий.</div>';
            return;
        }

        const sorted = events.slice().sort((a, b) => new Date(a.eventTime) - new Date(b.eventTime));

        sorted.forEach((ev) => {
            const own = ev.creatorId === currentUser.id;
            const card = document.createElement("div");
            card.className = `event-card${isPast(ev.eventTime) ? " event-past" : ""}`;
            card.innerHTML = `
                <div class="event-main">
                    <div class="event-header">
                        <span class="event-title">${escapeHtml(ev.title)}</span>
                        <span class="event-date">📅 ${formatEventDate(ev.eventTime)}</span>
                    </div>
                    <div class="event-meta">
                        <span>🎲 <b>${escapeHtml(ev.gameTitle || "Игра не указана")}</b></span>
                        <span>🧑‍🏫 ${escapeHtml(ev.creatorName || "—")}</span>
                        <span>🏢 ${escapeHtml(ev.branchName || "Филиал")}</span>
                        ${isPast(ev.eventTime) ? '<span class="game-status status-neutral">Завершено</span>' : ""}
                    </div>
                </div>
                ${own ? `<button type="button" class="btn btn-danger btn-small" data-delete="${ev.id}">Удалить</button>` : ""}
            `;
            container.appendChild(card);
        });
    } catch (error) {
        container.innerHTML = `<div class="empty-state error-text">${escapeHtml(error.message)}</div>`;
        console.error(error);
    }
}

async function loadExpertise() {
    const list = document.getElementById("expertiseList");
    if (!list) return;

    try {
        expertiseGames = await window.ApiService.getExpertise(currentUser.id);

        if (expertiseGames.length === 0) {
            list.innerHTML = '<span class="muted-text">Вы пока не отметили ни одной игры.</span>';
        } else {
            list.innerHTML = expertiseGames.map((game) => `
                <span class="chip">
                    ${escapeHtml(game.title)}
                    <button type="button" class="chip-remove" data-remove-expertise="${game.id}" title="Убрать из экспертизы">×</button>
                </span>
            `).join("");
        }

        await fillExpertiseSelect();
    } catch (error) {
        list.innerHTML = `<span class="error-text">${escapeHtml(error.message)}</span>`;
        console.error(error);
    }
}

async function fillExpertiseSelect() {
    const select = document.getElementById("expertiseGame");
    if (!select) return;

    try {
        // Экспертиза — про игру, а не про копию в конкретном филиале.
        allGamesCache = uniqueByTitle(await window.ApiService.getAllGames());
        const expertTitles = new Set(expertiseGames.map(titleKey));
        const candidates = allGamesCache.filter((game) => !expertTitles.has(titleKey(game)));

        select.innerHTML = '<option value="">Выберите игру</option>' + candidates
            .map((game) => {
                const genre = game.genre ? ` · ${escapeHtml(game.genre)}` : "";
                return `<option value="${game.id}">${escapeHtml(game.title)}${genre}</option>`;
            })
            .join("");

        if (candidates.length === 0) {
            select.innerHTML = '<option value="">Все игры уже добавлены</option>';
        }
    } catch (error) {
        select.innerHTML = `<option value="">${escapeHtml(error.message)}</option>`;
        console.error(error);
    }
}

async function fillMessageSelectors() {
    const eventSelect = document.getElementById("msgEvent");
    const recipientSelect = document.getElementById("msgRecipient");
    if (!eventSelect || !recipientSelect) return;

    try {
        const events = await window.ApiService.getEvents(branchId);
        const ownEvents = events
            .filter((ev) => ev.creatorId === currentUser.id)
            .sort((a, b) => new Date(a.eventTime) - new Date(b.eventTime));

        if (ownEvents.length === 0) {
            eventSelect.innerHTML = '<option value="">У вас пока нет мероприятий</option>';
        } else {
            eventSelect.innerHTML = '<option value="">Выберите мероприятие</option>' + ownEvents
                .map((ev) => `<option value="${ev.id}">${escapeHtml(ev.title)} · ${formatEventDate(ev.eventTime)}</option>`)
                .join("");
        }
    } catch (error) {
        eventSelect.innerHTML = `<option value="">${escapeHtml(error.message)}</option>`;
        console.error(error);
    }

    try {
        let participants = await window.ApiService.getEventParticipants(branchId);
        if (!participants.length) {
            participants = await window.ApiService.getEventParticipants();
        }

        if (participants.length === 0) {
            recipientSelect.innerHTML = '<option value="">Нет посетителей</option>';
        } else {
            recipientSelect.innerHTML = '<option value="">Выберите участника</option>' + participants
                .map((user) => `<option value="${user.id}">${escapeHtml(user.name)}${user.branchName ? " · " + escapeHtml(user.branchName) : ""}</option>`)
                .join("");
        }
    } catch (error) {
        recipientSelect.innerHTML = `<option value="">${escapeHtml(error.message)}</option>`;
        console.error(error);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    currentUser = JSON.parse(localStorage.getItem("currentUser") || "{}");
    branchId = currentUser.branchId ?? null;

    const subtitle = document.getElementById("masterSubtitle");
    if (subtitle) {
        subtitle.textContent = `${currentUser.branchName || "Филиал"} · планируйте обучение, турниры и игровые вечера.`;
    }

    const dateInput = document.getElementById("evDate");
    if (dateInput) {
        dateInput.min = new Date().toISOString().split("T")[0];
    }

    loadGameOptions();
    loadEvents();
    loadExpertise();
    fillMessageSelectors();

    document.getElementById("refreshEvents")?.addEventListener("click", loadEvents);

    document.getElementById("messageForm")?.addEventListener("submit", async (event) => {
        event.preventDefault();

        const eventId = Number(document.getElementById("msgEvent").value);
        const recipientId = Number(document.getElementById("msgRecipient").value);
        const text = document.getElementById("msgText").value.trim();

        if (!eventId) {
            alert("Выберите мероприятие.");
            return;
        }

        if (!recipientId) {
            alert("Выберите участника.");
            return;
        }

        if (!text) {
            alert("Введите текст сообщения.");
            return;
        }

        try {
            const response = await window.ApiService.sendEventMessage(
                eventId,
                currentUser.id,
                recipientId,
                text
            );
            event.target.reset();
            alert(response.message || "Сообщение отправлено участнику.");
        } catch (error) {
            alert(error.message);
        }
    });

    document.getElementById("eventForm")?.addEventListener("submit", async (event) => {
        event.preventDefault();

        const date = document.getElementById("evDate").value;
        const time = document.getElementById("evTime").value;
        const gameId = Number(document.getElementById("evGame").value);
        const title = document.getElementById("evTitle").value.trim();

        if (!gameId) {
            alert("Сначала выберите игру.");
            return;
        }

        if (!date || !time) {
            alert("Укажите дату и время мероприятия.");
            return;
        }

        try {
            await window.ApiService.createEvent({
                creatorId: currentUser.id,
                branchId: branchId ?? 1,
                gameId,
                title,
                eventTime: `${date}T${time}`
            });

            alert("Мероприятие опубликовано.");
            event.target.reset();
            if (dateInput) dateInput.min = new Date().toISOString().split("T")[0];
            await loadEvents();
            await fillMessageSelectors();
        } catch (error) {
            alert(error.message);
        }
    });

    document.getElementById("eventList")?.addEventListener("click", async (event) => {
        const button = event.target.closest("button[data-delete]");
        if (!button) return;

        if (!confirm("Удалить это мероприятие?")) return;

        try {
            await window.ApiService.deleteEvent(Number(button.dataset.delete), currentUser.id);
            await loadEvents();
            await fillMessageSelectors();
        } catch (error) {
            alert(error.message);
        }
    });

    document.getElementById("addExpertiseButton")?.addEventListener("click", async () => {
        const gameId = Number(document.getElementById("expertiseGame").value);
        if (!gameId) {
            alert("Выберите игру.");
            return;
        }

        try {
            await window.ApiService.addExpertise(currentUser.id, gameId);
            await loadExpertise();
        } catch (error) {
            alert(error.message);
        }
    });

    document.getElementById("expertiseList")?.addEventListener("click", async (event) => {
        const button = event.target.closest("button[data-remove-expertise]");
        if (!button) return;

        try {
            await window.ApiService.removeExpertise(currentUser.id, Number(button.dataset.removeExpertise));
            await loadExpertise();
        } catch (error) {
            alert(error.message);
        }
    });
});
