
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");
const loginButton = document.getElementById("loginButton");

// Check whether admin is already logged in
async function checkExistingLogin() {
    try {
        const response = await fetch("/api/auth/me");

        if (response.ok) {
            window.location.replace("admin.html");
        }
    } catch (error) {
        console.error("Session check failed:", error);
    }
}

checkExistingLogin();

// Handle login
loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;

    loginMessage.textContent = "";
    loginButton.disabled = true;
    loginButton.textContent = "Logging in...";

    try {
        const response = await fetch("/api/auth/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                username,
                password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Login failed.");
        }

        loginMessage.style.color = "#4CAF50";
        loginMessage.textContent = "Login successful!";

        window.location.replace("admin.html");

    } catch (error) {
        loginMessage.style.color = "#ff7777";
        loginMessage.textContent = error.message;
    } finally {
        loginButton.disabled = false;
        loginButton.textContent = "Login";
    }
});
