document.addEventListener("DOMContentLoaded", function () {
    const form = document.getElementById("adminLoginForm");
    const errorMessage = document.getElementById("error-message");

    form.addEventListener("submit", async function (event) {
        event.preventDefault();
        errorMessage.textContent = "";
        try {
            const res = await fetch("/admin-login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    username: document.getElementById("adminUsername").value,
                    password: document.getElementById("adminPassword").value,
                }),
            });
            const data = await res.json();
            if (!data.success) throw new Error(data.message || "Invalid login. Please try again.");
            sessionStorage.setItem("adminToken", data.token);
            sessionStorage.setItem("adminRole", data.role);
            window.location.href = "admin_dashboard.html";
        } catch (err) {
            errorMessage.textContent = err.message;
            errorMessage.style.color = "red";
        }
    });
});
