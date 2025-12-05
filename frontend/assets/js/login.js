console.log("login.js loaded");

const API_URL = "http://localhost:5000/api";

document.getElementById("loginBtn").addEventListener("click", async () => {
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value.trim();

  const message = document.getElementById("message");

  if (!email || !password) {
    message.textContent = "Email & password required";
    return;
  }

  const res = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const data = await res.json();

  if (!res.ok) {
    message.textContent = data.message;
    return;
  }

  localStorage.setItem("token", data.token);

  message.textContent = "Login successful!";

  window.location.href = "index.html";
});
