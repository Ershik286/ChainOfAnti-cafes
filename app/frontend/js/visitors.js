const ApiMock = require('../js/api-mock.js');

async function renderCatalog() {
    const games = await ApiMock.getGames();
    const grid = document.getElementById('gamesGrid');
    grid.innerHTML = '';

    games.forEach(game => {
        const isAvail = game.status === 'Доступна';
        const card = document.createElement('div');
        card.className = 'game-card';
        card.innerHTML = `
            <img src="data:image/svg+xml;utf8,<svg xmlns='http://w3.org' width='100' height='60'><rect width='100%' height='100%' fill='%23ddd'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' fill='%23666'>${game.title}</text></svg>">
            <div class="game-card-body">
                <div>
                    <div class="game-title">${game.title}</div>
                    <div class="game-meta">👥 Игроки: ${game.players} | ⏱ ${game.duration}</div>
                    <div class="game-meta">📍 Филиал: <b>${game.branch}</b></div>
                    <p style="font-size:12px; color:#666; margin-bottom:10px;">${game.description}</p>
                </div>
                <div>
                    <span class="game-status ${isAvail ? 'status-available' : 'status-unavailable'}">${game.status}</span>
                    <button class="btn btn-secondary" style="width:100%; font-size:12px;" onclick="alert('Сканирование QR-кодов будет доступно в мобильном приложении вне рамок 1-го релиза.')">Посмотреть правила</button>
                </div>
            </div>
        `;
        grid.appendChild(card);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
    if(user.username) document.getElementById('userInfo').innerText = `Гость: ${user.username}`;
    renderCatalog();
});
