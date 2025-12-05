console.log("profile.js loaded");

const API_URL = "http://localhost:5000/api";
const token = localStorage.getItem("token");

if (!token) {
  window.location.href = "login.html";
}

let userId = null;

async function getLoggedInUser() {
  try {
    const res = await fetch(`${API_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await res.json();
    userId = data._id;

    loadUserProfile();
  } catch (error) {
    console.log("Error loading user:", error);
    window.location.href = "login.html";
  }
}

async function loadUserProfile() {
  try {
    const res = await fetch(`${API_URL}/users/${userId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      throw new Error("Failed to load profile");
    }

    const data = await res.json();

    document.getElementById("username").textContent = data.name;
    document.getElementById("bio").textContent = data.bio || "No bio added yet";
    document.getElementById("avatarImage").src = data.avatar
      ? `http://localhost:5000${data.avatar}`
      : "https://plus.unsplash.com/premium_vector-1711987375329-6babe1ec0351?w=352&dpr=1&h=367&auto=format&fit=crop&q=60&ixlib=rb-4.1.0";

    document.getElementById("followersCount").textContent =
      data.followersCount ?? 0;
    document.getElementById("followingCount").textContent =
      data.followingCount ?? 0;

    document.getElementById("editName").value = data.name;
    document.getElementById("editBio").value = data.bio || "";
  } catch (error) {
    console.log("Error loading profile:", error);
  }
}

document.getElementById("saveBtn").addEventListener("click", async () => {
  const name = document.getElementById("editName").value;
  const bio = document.getElementById("editBio").value;

  try {
    const res = await fetch(`${API_URL}/users/${userId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name, bio }),
    });

    const data = await res.json();
    loadUserProfile();
  } catch (error) {
    console.log("Error updating profile:", error);
  }
});

document
  .getElementById("avatarInput")
  .addEventListener("change", async function () {
    const file = this.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("avatar", file);

    try {
      const res = await fetch(`${API_URL}/users/${userId}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (!res.ok) {
        const text = await res.text();
        console.log("Upload error response:", text);
        alert("Failed to upload avatar");
        return;
      }

      const data = await res.json();

      document.getElementById("avatarImage").src = data.avatar
        ? `http://localhost:5000${data.avatar}`
        : "https://plus.unsplash.com/premium_vector-1711987375329-6babe1ec0351?w=352&dpr=1&h=367&auto=format&fit=crop&q=60&ixlib=rb-4.1.0";
      
    } catch (error) {
      console.log("Error uploading avatar:", error);
    }
  });

getLoggedInUser();
