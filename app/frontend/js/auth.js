const ApiMock = require('../js/api-mock.js');

document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const role = document.getElementById('role').value;

    const res = await ApiMock.login(username, role);
    if (res.success) {
        localStorage.setItem('currentUser', JSON.stringify(res.user));
        // Перенаправление на соответствующее интерфейсное окно
        window.location.href = `${role}.html`;
    }
});
