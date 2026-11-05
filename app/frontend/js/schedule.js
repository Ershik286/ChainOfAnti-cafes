// Публичное расписание мероприятий: доступно всем ролям.
let scheduleEvents = [];

function formatScheduleDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleString("ru-RU", {
        weekday: "short",
        day: "numeric",
        month: "long",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function renderSchedule() {
    const container = document.getElementById("scheduleList");
    if (!container) return;

    const branchId = document.getElementById("scheduleBranch")?.value || "";
    const period = document.getElementById("schedulePeriod")?.value || "upcoming";
    const now = Date.now();

    let events = scheduleEvents.slice();

    if (branchId) {
        events = events.filter((ev) => String(ev.branchId) === branchId);
    }

    if (period === "upcoming") {
        events = events.filter((ev) => new Date(ev.eventTime).getTime() >= now - 60 * 60 * 1000);
    }

    container.innerHTML = "";

    if (events.length === 0) {
        container.innerHTML = '<div class="empty-state">Пока нет запланированных мероприятий по выбранным параметрам.</div>';
        return;
    }

    events.forEach((ev) => {
        const card = document.createElement("div");
        card.className = "event-card schedule-card";
        card.innerHTML = `
            <div class="schedule-date">
                <span class="schedule-day">${new Date(ev.eventTime).toLocaleDateString("ru-RU", { day: "2-digit" })}</span>
                <span class="schedule-month">${new Date(ev.eventTime).toLocaleDateString("ru-RU", { month: "short" })}</span>
            </div>
            <div class="schedule-body">
                <div class="schedule-title">${ev.title}</div>
                <div class="schedule-meta">
                    <span>🕒 ${formatScheduleDate(ev.eventTime)}</span>
                    <span>🎲 ${ev.gameTitle || "Игра не указана"}</span>
                    <span>🏢 ${ev.branchName || "Филиал"}</span>
                    <span>🧑‍🏫 ${ev.creatorName || "Ведущий"}</span>
                </div>
            </div>
        `;
        container.appendChild(card);
    });
}

async function loadBranchesAndSchedule() {
    const branchSelect = document.getElementById("scheduleBranch");
    const container = document.getElementById("scheduleList");

    try {
        const branches = await window.ApiService.getBranches();

        if (branchSelect) {
            branchSelect.innerHTML = '<option value="">Вся сеть</option>' + branches
                .map((branch) => `<option value="${branch.id}">${branch.name}</option>`)
                .join("");
        }

        scheduleEvents = await window.ApiService.getVisitorSchedule();
        renderSchedule();
    } catch (error) {
        if (container) {
            container.innerHTML = `<div class="empty-state error-text">${error.message}</div>`;
        }
        console.error(error);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("scheduleBranch")?.addEventListener("change", renderSchedule);
    document.getElementById("schedulePeriod")?.addEventListener("change", renderSchedule);

    loadBranchesAndSchedule();
});
