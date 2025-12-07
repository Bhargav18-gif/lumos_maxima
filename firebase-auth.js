// firebase-auth.js

// 1) Import Firebase modules from CDN (no bundler needed)
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js";
import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    updateProfile,
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";

// 2) Your Firebase config (from console)
const firebaseConfig = {
  apiKey: "AIzaSyCTHcUTeZOrLoxTi0NeBD_ExB8L2TdGw2s",
  authDomain: "actual-ae356.firebaseapp.com",
  projectId: "actual-ae356",
  storageBucket: "actual-ae356.firebasestorage.app",
  messagingSenderId: "975824578914",
  appId: "1:975824578914:web:5354d15798adbc1a64643b",
  measurementId: "G-CW2F5KZ6KY"
};

// 3) Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
console.log("✅ Firebase initialized:", app.name);

// Optional: expose to window for debugging
window._orbittoAuth = auth;

// Utility to show messages in auth pages
function showMessage(msg, isError = false) {
    const box = document.getElementById("auth-message");
    if (!box) return;
    box.textContent = msg;
    box.style.color = isError ? "red" : "green";
}

/* ======================
   SIGNUP PAGE HANDLING
====================== */

const signupForm = document.getElementById("signup-form");
if (signupForm) {
    console.log("📄 Signup page detected");

    signupForm.addEventListener("submit", async (e) => {
        e.preventDefault();  // <- this stops `signup.html?`

        const name = document.getElementById("signup-name").value.trim();
        const email = document.getElementById("signup-email").value.trim();
        const password = document.getElementById("signup-password").value;

        showMessage("Creating your account...");

        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            if (name) {
                await updateProfile(user, { displayName: name });
            }

            showMessage("Account created! Redirecting...");
            setTimeout(() => {
                window.location.href = "index.html"; // go to home after signup
            }, 1200);
        } catch (err) {
            console.error("Signup error:", err);
            let msg = "Something went wrong.";
            if (err.code === "auth/email-already-in-use") msg = "Email already registered.";
            else if (err.code === "auth/weak-password") msg = "Password too weak (min 6 chars).";
            else if (err.code === "auth/invalid-email") msg = "Invalid email.";
            showMessage(msg, true);
        }
    });
}

/* ======================
   LOGIN PAGE HANDLING
   (same file used on login.html)
====================== */

const loginForm = document.getElementById("login-form");
if (loginForm) {
    console.log("📄 Login page detected");

    loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const email = document.getElementById("login-email").value.trim();
        const password = document.getElementById("login-password").value;

        showMessage("Logging you in...");

        try {
            await signInWithEmailAndPassword(auth, email, password);
            showMessage("Login successful! Redirecting...");
            setTimeout(() => {
                window.location.href = "index.html";
            }, 1200);
        } catch (err) {
            console.error("Login error:", err);
            let msg = "Login failed.";
            if (err.code === "auth/user-not-found") msg = "No user with this email.";
            else if (err.code === "auth/wrong-password") msg = "Incorrect password.";
            else if (err.code === "auth/invalid-email") msg = "Invalid email.";
            showMessage(msg, true);
        }
    });
}

/* ======================
   NAVBAR LOGIN / LOGOUT LABEL
====================== */

onAuthStateChanged(auth, (user) => {
    console.log("🔄 Auth state changed:", user ? user.email : "No user");

    const loginLink =
        document.querySelector('a[href="login.html"].btn.primary-btn') ||
        document.querySelector('a[href="login.html"]');

    if (!loginLink) return;

    if (user) {
        // Logged in -> show Logout
        loginLink.textContent = user.displayName
            ? `Logout (${user.displayName})`
            : "Logout";
        loginLink.removeAttribute("href");
        loginLink.id = "logout-btn";

        loginLink.onclick = async () => {
            await signOut(auth);
            window.location.href = "index.html";
        };
    } else {
        // Logged out -> show Login
        loginLink.textContent = "Login";
        loginLink.href = "login.html";
        loginLink.onclick = null;
        loginLink.id = "";
    }
});
