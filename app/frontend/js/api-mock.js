const ApiMock = {
    // Авторизация
    login: async (username, role) => {
        await new Promise(resolve => setTimeout(resolve, 300));
        return { success: true, user: { username, role, branchId: 1, branchName: "Центральный филиал" } };
    },

    // Единый каталог настольных игр
    getGames: async () => {
        await new Promise(resolve => setTimeout(resolve, 400));
        return [
            { id: "BG-001", title: "Колонизаторы (Catan)", players: "3-4", duration: "60-90 мин", branch: "Центральный филиал", status: "Доступна", description: "Культовая экономическая стратегия.", availableGlobal: true },
            { id: "BG-002", title: "Каркассон", players: "2-5", duration: "35-45 мин", branch: "Центральный филиал", status: "Выдана", description: "Классика настолок с механикой тайлоукладывания.", availableGlobal: true },
            { id: "BG-003", title: "Мафия", players: "6-15", duration: "30-60 мин", branch: "Филиал на Ленина", status: "Доступна", description: "Психологическая ролевая игра.", availableGlobal: true },
            { id: "BG-004", title: "Ужас Аркхэма", players: "1-6", duration: "120-240 мин", branch: "Центральный филиал", status: "В ремонте", description: "Сложная кооперативная игра по мифам Лавкрафта.", availableGlobal: false }
        ];
    },

    // Система учета: выдача/возврат администратором
    checkoutGame: async (copyId, visitorName) => {
        console.log(`[API] Выдача игры ${copyId} посетителю ${visitorName}`);
        await new Promise(resolve => setTimeout(resolve, 300));
        return { success: true, message: "Игра успешно выдана гостю." };
    },

    returnGame: async (copyId, condition) => {
        console.log(`[API] Возврат игры ${copyId}, состояние: ${condition}`);
        await new Promise(resolve => setTimeout(resolve, 300));
        return { success: true, message: "Игра принята и возвращена на полку." };
    },

    // Профиль игромастера и расписание мероприятий
    getEvents: async (branchId) => {
        await new Promise(resolve => setTimeout(resolve, 300));
        return [
            { id: 1, title: "Обучающий вечер: Ужас Аркхэма", game: "Ужас Аркхэма", date: "24.10.2026", time: "18:00", host: "Игромастер Алекс", branch: "Центральный филиал" },
            { id: 2, title: "Турнир по Каркассону", game: "Каркассон", date: "26.10.2026", time: "19:30", host: "Игромастер Алекс", branch: "Центральный филиал" }
        ];
    },

    createEvent: async (eventData) => {
        await new Promise(resolve => setTimeout(resolve, 400));
        return { success: true };
    },

    // Дашборд менеджера сети (Базовая статистика популярности)
    getDashboardStats: async () => {
        await new Promise(resolve => setTimeout(resolve, 500));
        return {
            totalGames: 142, activeLoans: 18, totalBranches: 3,
            popularGames: [
                { title: "Колонизаторы", loansCount: 45 },
                { title: "Каркассон", loansCount: 38 },
                { title: "Взрывные котята", loansCount: 32 }
            ]
        };
    },

    toggleGlobalStatus: async (gameId, isAvailable) => {
        await new Promise(resolve => setTimeout(resolve, 200));
        return { success: true };
    }
};

module.exports = ApiMock;
