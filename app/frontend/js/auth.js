// Логика страниц входа и регистрации. Вход только по логину и паролю:
// роли пользователя определяет backend по учётной записи.
// Пользователь может иметь несколько ролей сразу — для стартовой страницы берём главную.
(() => {
    const ROLE_PAGES = {
        visitor: "visitors.html",
        admin: "admin.html",
        gamemaster: "gamemaster.html",
        manager: "manager-filials.html"
    };

    const ROLE_PRIORITY = ["manager", "admin", "gamemaster", "visitor"];

    const loginForm = document.getElementById("loginForm");
    if (!loginForm) return;

    const registerForm = document.getElementById("registerForm");
    const toggleButton = document.getElementById("authToggleButton");
    const toggleText = document.getElementById("authToggleText");
    const usernameInput = document.getElementById("username");
    const passwordInput = document.getElementById("password");
    const regBranch = document.getElementById("regBranch");
    const regPhone = document.getElementById("regPhone");
    const roleCheckboxes = Array.from(document.querySelectorAll('input[name="regRoles"]'));

    // Телефон обязателен только для игромастера: его контакты видят посетители.
    function isGameMasterSelected() {
        return roleCheckboxes.some((checkbox) => checkbox.checked && checkbox.value === "gamemaster");
    }

    function updatePhoneRequirement() {
        if (!regPhone) return;
        const required = isGameMasterSelected();
        regPhone.required = required;
        const hint = document.getElementById("regPhoneHint");
        if (hint) {
            hint.textContent = required
                ? "Телефон обязателен для игромастера: посетители увидят его в контактах."
                : "Телефон необязателен, но по нему с вами смогут связаться.";
        }
    }

    roleCheckboxes.forEach((checkbox) => checkbox.addEventListener("change", updatePhoneRequirement));
    updatePhoneRequirement();

    function escapeHtml(value) {
        return String(value ?? "").replace(/[&<>"']/g, (char) => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
        })[char]);
    }

    function showError(form, message) {
        let box = form.querySelector(".form-error");
        if (!box) {
            box = document.createElement("p");
            box.className = "form-error";
            form.appendChild(box);
        }
        box.textContent = message;
    }

    function clearError(form) {
        const box = form?.querySelector(".form-error");
        if (box) box.textContent = "";
    }

    function getUserRoles(user) {
        if (Array.isArray(user.roles) && user.roles.length) return user.roles;
        return user.role ? [user.role] : [];
    }

    function primaryRole(user) {
        const roles = getUserRoles(user);
        return ROLE_PRIORITY.find((role) => roles.includes(role)) || roles[0] || "visitor";
    }

    function finishAuth(user) {
        localStorage.setItem("currentUser", JSON.stringify(user));
        const page = ROLE_PAGES[primaryRole(user)];
        if (!page) {
            throw new Error(`Неизвестная роль пользователя: ${getUserRoles(user).join(", ")}`);
        }
        window.location.href = page;
    }

    // Филиалы для формы регистрации берём из публичного справочника.
    async function loadBranches() {
        if (!regBranch) return;
        try {
            const branches = await window.ApiService.getBranches();
            regBranch.innerHTML = '<option value="">Вся сеть (без филиала)</option>' +
                branches.map((branch) =>
                    `<option value="${branch.id}">${escapeHtml(branch.name)}</option>`).join("");
        } catch (error) {
            regBranch.innerHTML = '<option value="">Не удалось загрузить филиалы</option>';
            console.error(error);
        }
    }

    loadBranches();

    toggleButton?.addEventListener("click", () => {
        const registering = registerForm.hidden;
        loginForm.hidden = registering;
        registerForm.hidden = !registering;
        if (toggleText) {
            toggleText.textContent = registering ? "Уже есть аккаунт?" : "Нет аккаунта?";
        }
        toggleButton.textContent = registering ? "Войти" : "Зарегистрироваться";
        clearError(loginForm);
        clearError(registerForm);
        if (registering) regBranch?.focus();
    });

    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        clearError(loginForm);

        try {
            const user = await window.ApiService.login(
                usernameInput.value.trim(),
                passwordInput.value
            );
            finishAuth(user);
        } catch (error) {
            showError(loginForm, error.message);
        }
    });

    registerForm?.addEventListener("submit", async (event) => {
        event.preventDefault();
        clearError(registerForm);

        const username = document.getElementById("regUsername").value.trim();
        const password = document.getElementById("regPassword").value;
        const confirmation = document.getElementById("regPasswordConfirm").value;
        const roles = Array.from(document.querySelectorAll('input[name="regRoles"]:checked'))
            .map((checkbox) => checkbox.value);

        if (!roles.length) {
            showError(registerForm, "Выберите хотя бы одну роль.");
            return;
        }
        if (password !== confirmation) {
            showError(registerForm, "Пароли не совпадают.");
            return;
        }
        if (password.length < 4) {
            showError(registerForm, "Пароль должен содержать минимум 4 символа.");
            return;
        }

        const phone = regPhone?.value.trim() || "";
        if (roles.includes("gamemaster") && !phone) {
            showError(registerForm, "Для игромастера укажите контактный телефон.");
            regPhone?.focus();
            return;
        }

        const branchValue = regBranch?.value || "";
        const payload = {
            username,
            password,
            roles,
            branchId: branchValue ? Number(branchValue) : null,
            phone: phone || null
        };

        try {
            const user = await window.ApiService.register(payload);
            finishAuth(user);
        } catch (error) {
            showError(registerForm, error.message);
        }
    });
})();
