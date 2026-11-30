window.ApiMock = {
    // Роль в моке не передаётся: как и в реальном API, она определяется учётной записью.
    login: async (username) => {
        await new Promise(r => setTimeout(r, 200));
        return { success: true, user: { username, roles: ["visitor"], branchId: 1, branchName: "Центральный филиал" } };
    },

    getGames: async () => {
        await new Promise(r => setTimeout(r, 200));
        return [
            { id: "BG-001", title: "Колонизаторы (Catan)", players: "3-4", duration: "60-90 мин", branch: "Центральный филиал", status: "Доступна", description: "Культовая экономическая стратегия.", availableGlobal: true },
            { id: "BG-002", title: "Каркассон", players: "2-5", duration: "35-45 мин", branch: "Центральный филиал", status: "Выдана", description: "Классика настолок с механикой тайлоукладывания.", availableGlobal: true },
            { id: "BG-003", title: "Мафия", players: "6-15", duration: "30-60 мин", branch: "Филиал на Ленина", status: "Доступна", description: "Психологическая ролевая игра.", availableGlobal: true }
        ];
    },

    checkoutGame: async (copyId, visitorName) => {
        await new Promise(r => setTimeout(r, 200));
        return { success: true, message: `Игра ${copyId} успешно выдана посетителям.` };
    },

    returnGame: async (copyId, condition) => {
        await new Promise(r => setTimeout(r, 200));
        return { success: true, message: `Игра ${copyId} успешно принята.` };
    },

    getEvents: async () => {
        await new Promise(r => setTimeout(r, 100));
        return [
            { id: 1, title: "Турнир по Каркассону", game: "Каркассон", date: "2026-11-10", time: "19:00", host: "Игромастер Алекс", branch: "Центральный филиал" }
        ];
    },

    createEvent: async (eventData) => {
        await new Promise(r => setTimeout(r, 200));
        return { success: true };
    },

    getDashboardStats: async () => {
        await new Promise(r => setTimeout(r, 200));
        return {
            totalGames: 142, activeLoans: 18,
            popularGames: [{ title: "Колонизаторы", loansCount: 45 }, { title: "Каркассон", loansCount: 38 }]
        };
    },

    toggleGlobalStatus: async (gameId, isAvailable) => {
        return { success: true };
    }
};
