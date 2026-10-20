const ApiMock = require('../js/api-mock.js');

async function initDashboard() {
    const stats = await ApiMock.getDashboardStats();
    document.getElementById('totalGames').innerText = stats.totalGames;
    document.getElementById('activeLoans').innerText = stats.activeLoans;

    const popTbody = document.getElementById('popularBody');
    popTbody.innerHTML = '';
    stats.popularGames.forEach(g => {
        popTbody.innerHTML += `<tr><td><b>${g.title}</b></td><td>🎲 ${g.loansCount} раз</td></tr>`;
    });

    const games = await ApiMock.getGames();
    const catTbody = document.getElementById('managerCatalogBody');
    catTbody.innerHTML = '';
    games.forEach(g => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><code>${g.id}</code></td>
            <td>${g.title}</td>
            <td><span class="game-status ${g.availableGlobal ? 'status-available' : 'status-unavailable'}">${g.availableGlobal ? 'Доступна' : 'Скрыта'}</span></td>
            <td><button class="btn ${g.availableGlobal ? 'btn-danger' : 'btn-success'}" style="padding:4px 8px; font-size:11px;" onclick="changeStatus('${g.id}', ${!g.availableGlobal})">${g.availableGlobal ? 'Скрыть' : 'Включить'}</button></td>
        `;
        catTbody.appendChild(tr);
    });
}

window.changeStatus = async (id, status) => {
    await ApiMock.toggleGlobalStatus(id, status);
    alert(`Статус игры ${id} изменен в глобальном каталоге сети.`);
    initDashboard();
};

document.addEventListener('DOMContentLoaded', initDashboard);
