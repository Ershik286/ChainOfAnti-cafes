// Бронирование столика игромастером под своё мероприятие.
// Отдельная логика и отдельная форма: в отличие от гостевой брони, игромастер
// указывает повод мероприятия и игру, а филиал берётся из его учётной записи.
let currentUser = {};
let branchId = null;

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

function toLocalInputValue(date) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function bookingStatusClass(status) {
    if (status === "Active") return "status-available";
    if (status === "Completed") return "status-neutral";
    return "status-unavailable";
}

async function loadGmGames() {
    const select = document.getElementById("gmGame");
    if (!select) return;

    try {
        let games = await window.ApiService.getAllGames(branchId);
        if (!games.length) {
            games = await window.ApiService.getAllGames();
        }

        // Одно название игры — один пункт списка, без дублей копий из филиалов.
        const seen = new Set();
        const unique = games
            .slice()
            .sort((a, b) => a.id - b.id)
            .filter((game) => {
                const key = String(game.title).trim().toLowerCase();
                if (seen.has(key)) return false;
                seen.add(key);
                return true;
            });

        select.innerHTML = '<option value="">Без конкретной игры</option>' + unique
            .map((game) => `<option value="${game.id}">${escapeHtml(game.title)}</option>`)
            .join("");
    } catch (error) {
        select.innerHTML = '<option value="">Не удалось загрузить игры</option>';
        console.error(error);
    }
}

function fillDefaultTimes() {
    const startInput = document.getElementById("gmStart");
    const endInput = document.getElementById("gmEnd");
    if (!startInput || !endInput) return;

    const start = new Date();
    start.setMinutes(start.getMinutes() + (30 - (start.getMinutes() % 30)) % 30, 0, 0);
    const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);

    startInput.value = toLocalInputValue(start);
    endInput.value = toLocalInputValue(end);
}

async function loadGmBookings() {
    const tbody = document.getElementById("gmBookingsBody");
    if (!tbody) return;

    try {
        const bookings = (await window.ApiService.getBookings(currentUser.id))
            .filter((booking) => booking.bookingType === "Table")
            .sort((a, b) => new Date(b.startTime) - new Date(a.startTime));

        if (bookings.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6">Вы пока не бронировали столик. Заполните форму выше.</td></tr>';
            return;
        }

        tbody.innerHTML = bookings.map((booking) => {
            const action = booking.status === "Active"
                ? `<button type="button" class="btn btn-danger btn-small" data-cancel-table="${booking.id}">Отменить</button>`
                : "—";

            return `
                <tr>
                    <td><code>${booking.id}</code></td>
                    <td>${escapeHtml(booking.comment || "—")}</td>
                    <td>${escapeHtml(booking.tableInfo || "—")}</td>
                    <td>${formatDateTime(booking.startTime)} — ${formatDateTime(booking.endTime)}</td>
                    <td><span class="game-status ${bookingStatusClass(booking.status)}">${escapeHtml(booking.statusText)}</span></td>
                    <td>${action}</td>
                </tr>
            `;
        }).join("");
    } catch (error) {
        tbody.innerHTML = `<tr><td colspan="6" class="error-text">${escapeHtml(error.message)}</td></tr>`;
        console.error(error);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    currentUser = JSON.parse(localStorage.getItem("currentUser") || "{}");
    branchId = currentUser.branchId ?? null;

    const branchLabel = document.getElementById("gmBranchLabel");
    if (branchLabel) {
        branchLabel.textContent = currentUser.branchName || "Ваш филиал";
    }

    fillDefaultTimes();
    loadGmGames();
    loadGmBookings();

    document.getElementById("refreshGmBookings")?.addEventListener("click", loadGmBookings);

    document.getElementById("gmTableBookingForm")?.addEventListener("submit", async (event) => {
        event.preventDefault();

        const purpose = document.getElementById("gmPurpose").value.trim();
        const tableInfo = document.getElementById("gmTableInfo").value.trim();
        const startValue = document.getElementById("gmStart").value;
        const endValue = document.getElementById("gmEnd").value;
        const comment = document.getElementById("gmComment").value.trim();
        const gameSelect = document.getElementById("gmGame");
        const gameTitle = gameSelect?.value ? gameSelect.selectedOptions[0]?.textContent?.trim() : "";

        if (!purpose) {
            alert("Укажите повод или название мероприятия.");
            return;
        }

        if (!tableInfo) {
            alert("Укажите стол или зону.");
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

        const notes = [
            `Мероприятие: ${purpose}`,
            gameTitle ? `Игра: ${gameTitle}` : null,
            comment ? `Комментарий: ${comment}` : null
        ].filter(Boolean).join("\n");

        try {
            const response = await window.ApiService.createBooking({
                userId: currentUser.id,
                type: "Table",
                gameId: null,
                branchId: branchId ?? 1,
                startTime: start.toISOString(),
                endTime: end.toISOString(),
                tableInfo,
                comment: notes
            });

            event.target.reset();
            fillDefaultTimes();
            await loadGmBookings();
            alert(response.message || "Столик забронирован.");
        } catch (error) {
            alert(error.message);
        }
    });

    document.getElementById("gmBookingsBody")?.addEventListener("click", async (event) => {
        const button = event.target.closest("button[data-cancel-table]");
        if (!button) return;

        if (!confirm("Отменить бронь столика?")) return;

        try {
            await window.ApiService.cancelBooking(Number(button.dataset.cancelTable), currentUser.id);
            await loadGmBookings();
        } catch (error) {
            alert(error.message);
        }
    });
});
