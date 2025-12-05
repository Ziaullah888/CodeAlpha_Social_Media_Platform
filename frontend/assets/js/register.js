console.log("register.js loaded");

const API_URL = "http://localhost:5000/api";

document.getElementById("registerBtn").addEventListener("click", async () => {
  const name = document.getElementById("name").value.trim();
  const username = document.getElementById("username").value.trim();
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value.trim();

  const message = document.getElementById("message");

  if (!name || !email || !password || !username) {
    message.textContent = "All fields are required";
    return;
  }

  const res = await fetch(`${API_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, username, email, password }),
  });

  const data = await res.json();

  if (!res.ok) {
    message.textContent = data.message;
    return;
  }

  message.textContent = 'Account Created.'
  window.location.href = "login.html";
});
