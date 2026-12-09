const API_BASE_URL = "http://127.0.0.1:8000";

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");

const loginButton = document.getElementById("loginButton");
const registerButton = document.getElementById("registerButton");

const message = document.getElementById("message");


// DISPLAY MESSAGE

function showMessage(text, type) {
    message.textContent = text;
    message.className = `message ${type}`;
}


// PASSWORD VISIBILITY

if (togglePassword && passwordInput) {

    togglePassword.addEventListener("click", () => {

        const showPassword =
            passwordInput.type === "password";

        passwordInput.type =
            showPassword ? "text" : "password";

        togglePassword.textContent =
            showPassword ? "Hide" : "Show";

        togglePassword.setAttribute(
            "aria-pressed",
            String(showPassword)
        );

    });

}


function resetPasswordVisibility() {

    passwordInput.type = "password";

    if (togglePassword) {

        togglePassword.textContent = "Show";

        togglePassword.setAttribute(
            "aria-pressed",
            "false"
        );

    }

}


// LOGIN FUNCTIONALITY

if (loginForm) {

    loginForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const email =
            document.getElementById("email").value.trim();

        const password = passwordInput.value;

        message.textContent = "";
        message.className = "message";

        loginButton.disabled = true;
        loginButton.textContent = "Signing in...";

        try {

            sessionStorage.removeItem("access_token");

            const response = await fetch(
                `${API_BASE_URL}/login`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        email,
                        password
                    }),

                    cache: "no-store"
                }
            );

            const data = await response.json();

            if (!response.ok) {

                if (response.status === 401) {

                    showMessage(
                        "Invalid email or password.",
                        "error"
                    );

                } else if (response.status === 422) {

                    showMessage(
                        "Please enter valid login details.",
                        "error"
                    );

                } else {

                    showMessage(
                        "Login failed. Please try again.",
                        "error"
                    );

                }

                return;

            }

            if (
                typeof data.access_token !== "string" ||
                !data.access_token
            ) {
                throw new Error("Token missing");
            }

            sessionStorage.setItem(
                "access_token",
                data.access_token
            );

            passwordInput.value = "";

            resetPasswordVisibility();

            showMessage(
                `Login successful! Welcome, ${data.full_name || "User"}.`,
                "success"
            );

            window.location.replace("index.html");

        } catch (error) {

            showMessage(
                "Unable to complete login. Check the backend server.",
                "error"
            );

        } finally {

            loginButton.disabled = false;

            loginButton.textContent = "Sign In →";

        }

    });

}


// REGISTRATION FUNCTIONALITY

if (registerForm) {

    registerForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const fullName =
            document.getElementById("fullName").value.trim();

        const email =
            document.getElementById("email").value.trim();

        const password = passwordInput.value;

        const confirmPassword =
            document.getElementById("confirmPassword").value;

        message.textContent = "";
        message.className = "message";

        if (
            !fullName ||
            !email ||
            !password ||
            !confirmPassword
        ) {

            showMessage(
                "Please fill in all fields.",
                "error"
            );

            return;

        }

        if (Array.from(fullName).length > 100) {

            showMessage(
                "Full name must not exceed 100 characters.",
                "error"
            );

            return;

        }

        if (Array.from(email).length > 100) {

            showMessage(
                "Email must not exceed 100 characters.",
                "error"
            );

            return;

        }

        const passwordLength = Array.from(password).length;

        if (
            passwordLength < 12 ||
            passwordLength > 128
        ) {

            showMessage(
                "Password must contain 12 to 128 characters.",
                "error"
            );

            return;

        }

        if (password !== confirmPassword) {

            showMessage(
                "Passwords do not match.",
                "error"
            );

            return;

        }

        registerButton.disabled = true;

        registerButton.textContent =
            "Creating account...";

        try {

            const response = await fetch(
                `${API_BASE_URL}/register`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        full_name: fullName,
                        email,
                        password
                    }),

                    cache: "no-store"
                }
            );

            if (!response.ok) {

                if (response.status === 409) {

                    showMessage(
                        "An account with this email already exists.",
                        "error"
                    );

                } else if (
                    response.status === 400 ||
                    response.status === 422
                ) {

                    showMessage(
                        "Please enter valid registration details.",
                        "error"
                    );

                } else {

                    showMessage(
                        "Registration failed. Please try again.",
                        "error"
                    );

                }

                return;

            }

            sessionStorage.removeItem("access_token");

            registerForm.reset();

            resetPasswordVisibility();

            showMessage(
                "Account created successfully! Please sign in.",
                "success"
            );

        } catch (error) {

            showMessage(
                "Unable to connect to the backend server.",
                "error"
            );

        } finally {

            registerButton.disabled = false;

            registerButton.textContent =
                "Create Account →";

        }

    });

}