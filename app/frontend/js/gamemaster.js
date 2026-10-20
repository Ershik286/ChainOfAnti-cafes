const ApiMock = require('../js/api-mock.js');

async function loadEvents() {
    const events = await ApiMock.getEvents(1);
    const container = document.getElementById('eventList');
    container.innerHTML = '';
    events.forEach(ev => {
        const div = document.createElement('div');
        div.className = 'event-card';
        div.innerHTML = `
            <div class="event-header"><span>${ev.title}</span><span>📅 ${ev.date} в ${ev.time}</span></div>
            <div style="font-size: 13px; color: #555;">Игра: <b>${ev.game}</b> | Ведущий: ${ev.host} (📍 ${ev.branch})</div>
        `;
        container.appendChild(div);
    });
}

document.getElementById('eventForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    await ApiMock.createEvent({
        title: document.getElementById('evTitle').value,
        game: document.getElementById('evGame').value,
        date: document.getElementById('evDate').value,
        time: document.getElementById('evTime').value
    });
    alert('Событие успешно запланировано в вашем филиале!');
    loadEvents();
    document.getElementById('eventForm').reset();
});

document.addEventListener('DOMContentLoaded', () => {
    const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
    document.getElementById('userInfo').innerText = `${user.username} (${user.branchName})`;
    loadEvents();
});
