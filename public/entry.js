// One-click entry points: guest account and demo admin.
async function startGuestSession(button) {
    if (button) {
        button.disabled = true;
        button.textContent = 'Preparing your demo...';
    }
    try {
        const res = await fetch('/guest-login', { method: 'POST' });
        const data = await res.json();
        if (!data.success) throw new Error(data.message);
        localStorage.setItem('currentUser', data.username);
        localStorage.setItem('isGuest', '1');
        window.location.href = 'dashboard.html';
    } catch (err) {
        alert((err && err.message) || 'Guest access is unavailable right now. Please try again.');
        if (button) {
            button.disabled = false;
            button.textContent = 'Continue as guest';
        }
    }
}

async function startDemoAdmin(button) {
    if (button) button.disabled = true;
    try {
        const res = await fetch('/admin-demo', { method: 'POST' });
        const data = await res.json();
        if (!data.success) throw new Error(data.message);
        sessionStorage.setItem('adminToken', data.token);
        sessionStorage.setItem('adminRole', data.role);
        window.location.href = 'admin_dashboard.html';
    } catch (err) {
        alert((err && err.message) || 'Demo admin is unavailable right now.');
        if (button) button.disabled = false;
    }
}
