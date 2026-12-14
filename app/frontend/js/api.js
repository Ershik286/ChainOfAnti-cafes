// Сетевой слой: все запросы к ASP.NET Core API собраны здесь.
const API_BASE = "http://localhost:5000/api";

async function apiRequest(url, options = {}) {
    let response;

    try {
        response = await fetch(url, options);
    } catch (error) {
        throw new Error("Не удалось подключиться к серверу. Запущен ли backend на http://localhost:5000?");
    }

    const text = await response.text();
    let data = null;

    if (text) {
        try {
            data = JSON.parse(text);
        } catch {
            data = { message: text };
        }
    }

    if (!response.ok) {
        throw new Error((data && (data.message || data.title)) || `Ошибка запроса (${response.status})`);
    }

    return data;
}

// Собирает query-строку, пропуская пустые значения.
function buildQuery(params = {}) {
    const search = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value === null || value === undefined || value === "") return;
        search.append(key, value);
    });

    const query = search.toString();
    return query ? `?${query}` : "";
}

window.ApiService = {
    // ============ Авторизация ============
    login: async (username, password) => {
        return await apiRequest(`${API_BASE}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });
    },

    register: async (data) => {
        return await apiRequest(`${API_BASE}/auth/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });
    },

    // ============ Каталог ============
    // Публичный каталог: только игры, доступные во всей сети.
    getGames: async (branchId = null) => {
        return await apiRequest(`${API_BASE}/games${buildQuery({ branchId })}`);
    },

    // Полный каталог для персонала (включая скрытые игры).
    getAllGames: async (branchId = null) => {
        return await apiRequest(`${API_BASE}/games${buildQuery({ includeHidden: true, branchId })}`);
    },

    getGame: async (gameId) => {
        return await apiRequest(`${API_BASE}/games/${gameId}`);
    },

    // ============ Посетитель ============
    getBranches: async () => {
        return await apiRequest(`${API_BASE}/visitors/branches`);
    },

    getVisitorCatalog: async (branchId = null) => {
        return await apiRequest(`${API_BASE}/visitors/catalog${buildQuery({ branchId })}`);
    },

    getVisitorSchedule: async (branchId = null) => {
        return await apiRequest(`${API_BASE}/visitors/schedule${buildQuery({ branchId })}`);
    },

    getBookings: async (userId) => {
        return await apiRequest(`${API_BASE}/visitors/bookings${buildQuery({ userId })}`);
    },

    createBooking: async (data) => {
        const params = buildQuery({
            userId: data.userId,
            type: data.type,
            gameId: data.type === "Game" ? data.gameId : null,
            branchId: data.branchId,
            startTime: data.startTime,
            endTime: data.endTime,
            tableInfo: data.tableInfo,
            comment: data.comment
        });

        return await apiRequest(`${API_BASE}/visitors/bookings${params}`, { method: "POST" });
    },

    cancelBooking: async (bookingId, userId) => {
        return await apiRequest(
            `${API_BASE}/visitors/bookings/${bookingId}${buildQuery({ userId })}`,
            { method: "DELETE" }
        );
    },

    payBooking: async (bookingId, userId) => {
        return await apiRequest(
            `${API_BASE}/visitors/bookings/${bookingId}/pay${buildQuery({ userId })}`,
            { method: "POST" }
        );
    },

    // Сообщения о мероприятиях, адресованные посетителю.
    getMyEventMessages: async (userId) => {
        return await apiRequest(`${API_BASE}/visitors/event-messages${buildQuery({ userId })}`);
    },

    // Контакты игромастеров и обращения в техподдержку.
    getGamemasters: async () => {
        return await apiRequest(`${API_BASE}/visitors/gamemasters`);
    },

    getMySupportRequests: async (userId) => {
        return await apiRequest(`${API_BASE}/visitors/support${buildQuery({ userId })}`);
    },

    createSupportRequest: async (userId, subject, message) => {
        return await apiRequest(`${API_BASE}/visitors/support${buildQuery({ userId })}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ subject, message })
        });
    },

    // ============ Администратор филиала ============
    getAdminInventory: async (branchId = null) => {
        return await apiRequest(`${API_BASE}/admin/inventory${buildQuery({ branchId })}`);
    },

    getActiveLoans: async (branchId = null) => {
        return await apiRequest(`${API_BASE}/admin/loans${buildQuery({ branchId })}`);
    },

    checkoutGame: async (gameId, tableInfo, branchId = null) => {
        const params = buildQuery({ gameId, tableInfo, branchId });
        return await apiRequest(`${API_BASE}/admin/checkout${params}`, { method: "POST" });
    },

    returnGame: async (gameId, isDamaged, condition = null, branchId = null) => {
        const params = buildQuery({ gameId, isDamaged, condition, branchId });
        return await apiRequest(`${API_BASE}/admin/return${params}`, { method: "POST" });
    },

    setGameCondition: async (gameId, condition) => {
        const params = buildQuery({ gameId, condition });
        return await apiRequest(`${API_BASE}/admin/condition${params}`, { method: "POST" });
    },

    setMaintenance: async (gameId, inMaintenance) => {
        const params = buildQuery({ gameId, inMaintenance });
        return await apiRequest(`${API_BASE}/admin/maintenance${params}`, { method: "POST" });
    },

    getAdminBookings: async (branchId = null, activeOnly = true) => {
        return await apiRequest(`${API_BASE}/admin/bookings${buildQuery({ branchId, activeOnly })}`);
    },

    completeBooking: async (bookingId) => {
        return await apiRequest(`${API_BASE}/admin/bookings/${bookingId}/complete`, { method: "POST" });
    },

    // ============ Игромастер ============
    createEvent: async (eventData) => {
        const params = buildQuery({
            creatorId: eventData.creatorId,
            gameId: eventData.gameId,
            title: eventData.title,
            eventTime: eventData.eventTime,
            branchId: eventData.branchId
        });

        return await apiRequest(`${API_BASE}/gamemaster/create-event${params}`, { method: "POST" });
    },

    getEvents: async (branchId = null) => {
        return await apiRequest(`${API_BASE}/gamemaster/events${buildQuery({ branchId })}`);
    },

    deleteEvent: async (eventId, creatorId) => {
        return await apiRequest(
            `${API_BASE}/gamemaster/events/${eventId}${buildQuery({ creatorId })}`,
            { method: "DELETE" }
        );
    },

    getExpertise: async (masterId) => {
        return await apiRequest(`${API_BASE}/gamemaster/expertise${buildQuery({ masterId })}`);
    },

    addExpertise: async (masterId, gameId) => {
        const params = buildQuery({ masterId, gameId });
        return await apiRequest(`${API_BASE}/gamemaster/expertise${params}`, { method: "POST" });
    },

    removeExpertise: async (masterId, gameId) => {
        const params = buildQuery({ masterId, gameId });
        return await apiRequest(`${API_BASE}/gamemaster/expertise${params}`, { method: "DELETE" });
    },

    // Сообщение участнику о мероприятии.
    getEventParticipants: async (branchId = null) => {
        return await apiRequest(`${API_BASE}/gamemaster/participants${buildQuery({ branchId })}`);
    },

    sendEventMessage: async (eventId, creatorId, recipientId, text) => {
        const params = buildQuery({ creatorId, recipientId });
        return await apiRequest(`${API_BASE}/gamemaster/events/${eventId}/message${params}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text })
        });
    },

    // ============ Менеджер сети ============
    getManagerStats: async () => {
        return await apiRequest(`${API_BASE}/manager/stats`);
    },

    getBranchStats: async () => {
        return await apiRequest(`${API_BASE}/manager/branches`);
    },

    toggleAvailability: async (gameId, isAvailable) => {
        const params = buildQuery({ gameId, isAvailable });
        return await apiRequest(`${API_BASE}/manager/toggle-availability${params}`, { method: "POST" });
    },

    getInventoryRequests: async () => {
        return await apiRequest(`${API_BASE}/manager/requests`);
    },

    createPurchase: async (data) => {
        const params = buildQuery({
            title: data.title,
            branchId: data.branchId,
            quantity: data.quantity,
            amount: data.amount,
            notes: data.notes
        });

        return await apiRequest(`${API_BASE}/manager/purchases${params}`, { method: "POST" });
    },

    completePurchase: async (requestId) => {
        return await apiRequest(`${API_BASE}/manager/purchases/${requestId}/complete`, { method: "POST" });
    },

    cancelRequest: async (requestId) => {
        return await apiRequest(`${API_BASE}/manager/requests/${requestId}/cancel`, { method: "POST" });
    },

    transferGame: async (gameId, toBranchId, notes = null) => {
        const params = buildQuery({ gameId, toBranchId, notes });
        return await apiRequest(`${API_BASE}/manager/transfer${params}`, { method: "POST" });
    },

    // Обращения в техподдержку: просмотр и ответ менеджера сети.
    getSupportRequests: async (activeOnly = false) => {
        return await apiRequest(`${API_BASE}/manager/support${buildQuery({ activeOnly })}`);
    },

    answerSupportRequest: async (requestId, answer) => {
        return await apiRequest(
            `${API_BASE}/manager/support/${requestId}/answer${buildQuery({ answer })}`,
            { method: "POST" }
        );
    }
};
