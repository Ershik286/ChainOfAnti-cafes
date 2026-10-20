const ApiMock = require('../js/api-mock.js');

async function loadTable() {
    const games = await ApiMock.getGames();
    const tbody = document.getElementById('inventoryBody');
    tbody.innerHTML = '';
    games.forEach(g => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td><code>${g.id}</code></td><td><b>${g.title}</b></td><td><span class="game-status">${g.status}</span></td>`;
        tbody.appendChild(tr);
    });
}

document.getElementById('checkoutForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const res = await ApiMock.checkoutGame(document.getElementById('outId').value, document.getElementById('outUser').value);
    alert(res.message);
    loadTable();
    document.getElementById('checkoutForm').reset();
});

document.getElementById('returnForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const res = await ApiMock.returnGame(document.getElementById('inId').value, document.getElementById('condition').value);
    alert(res.message);
    loadTable();
    document.getElementById('returnForm').reset();
});

document.addEventListener('DOMContentLoaded', () => {
    const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
    document.getElementById('userInfo').innerText = `Админ: ${user.branchName}`;
    loadTable();
});
