console.log("feed.js loaded");

const API_URL = "http://localhost:5000/api";
const API_ORIGIN = "http://localhost:5000";
const token = localStorage.getItem("token");

if (!token) {
  window.location.href = "login.html";
}

const DEFAULT_AVATAR =
  "https://plus.unsplash.com/premium_vector-1711987375329-6babe1ec0351?w=352&dpr=1&h=367&auto=format&fit=crop&q=60&ixlib=rb-4.1.0";

const socket = io(API_ORIGIN);
let currentUser = null;

socket.on("newComment", (comment) => {
  addCommentToUI(comment);
});

document.getElementById("postBtn").addEventListener("click", createPost);

initFeed();

async function initFeed() {
  try {
    await fetchCurrentUser();
    await loadPosts();
  } catch (err) {
    console.error("Init error:", err);
    localStorage.removeItem("token");
    window.location.href = "login.html";
  }
}

async function fetchCurrentUser() {
  const res = await fetch(`${API_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    throw new Error("Unable to fetch current user");
  }

  currentUser = await res.json();
}

function joinPost(postId) {
  socket.emit("joinPost", postId);
}

async function createPost() {
  const content = document.getElementById("postContent").value.trim();
  const imageFile = document.getElementById("postImage").files[0];

  if (!content && !imageFile) {
    alert("Write something or upload an image!");
    return;
  }

  const formData = new FormData();
  formData.append("content", content);
  if (imageFile) formData.append("image", imageFile);

  try {
    const res = await fetch(`${API_URL}/posts`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.message || "Failed to create post");
    }

    document.getElementById("postContent").value = "";
    document.getElementById("postImage").value = "";
    await loadPosts();
  } catch (err) {
    console.error("Post error:", err);
    alert(err.message || "Failed to post.");
  }
}

async function loadPosts() {
  const res = await fetch(`${API_URL}/posts`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    console.error("Failed to load posts");
    return;
  }

  const posts = await res.json();
  if (!Array.isArray(posts)) {
    console.error("Invalid posts payload", posts);
    return;
  }

  const container = document.getElementById("postsList");
  container.innerHTML = "";

  if (!posts.length) {
    container.innerHTML =
      '<p style="text-align:center; color:#666;">No posts yet</p>';
    return;
  }

  posts.forEach((post) => {
    joinPost(post._id);
    const card = document.createElement("div");
    card.classList.add("post-card");
    card.innerHTML = buildPostMarkup(post);
    container.appendChild(card);
    loadComments(post._id);
  });
}

function buildPostMarkup(post) {
  const user = post.user_id || {};
  const avatar = user.avatar ? `${API_ORIGIN}${user.avatar}` : DEFAULT_AVATAR;
  const isAuthor = currentUser?._id === user._id;
  const isFollowingAuthor = !isAuthor && isFollowingUser(user._id);

  return `
    <div class="post-header">
      <img class="avatar" src="${avatar}" alt="${user.username || "User"}"/>
      <div class="post-user-info">
        <span class="username">${user.username || "Unknown User"}</span>
        <span class="time">${new Date(post.createdAt).toLocaleString()}</span>
      </div>
      ${
        !isAuthor && user._id
          ? `<button class="follow-btn ${
              isFollowingAuthor ? "following" : ""
            }" data-follow-btn="${user._id}" onclick="toggleFollow('${
              user._id
            }')">${isFollowingAuthor ? "Following" : "Follow"}</button>`
          : ""
      }
    </div>
    <p class="post-content">${post.content || ""}</p>
    ${
      post.image
        ? `<img class="post-image" src="${API_ORIGIN}${post.image}" alt="Post Image">`
        : ""
    }
    <div class="post-actions">
      <button 
        class="like-btn ${post.likedByCurrentUser ? "liked" : ""}" 
        data-like-btn="${post._id}" 
        onclick="toggleLike('${post._id}')"
      >
        ${post.likedByCurrentUser ? "Unlike" : "Like"}
      </button>
      <span class="likes-counter">
        <span data-like-count="${post._id}">${post.likesCount || 0}</span> likes
      </span>
    </div>
    <div class="comments-section">
      <h4>Comments</h4>
      <div class="comments-list" id="comments-${post._id}">
        <p style="color: gray; font-size: 14px;">Loading comments...</p>
      </div>
      <div class="comment-form">
        <input 
          type="text" 
          placeholder="Write a comment..." 
          class="comment-input" 
          id="commentInput-${post._id}"
        >
        <button class="comment-btn" onclick="addComment('${post._id}')">Send</button>
      </div>
    </div>
  `;
}

async function addComment(postId) {
  const input = document.getElementById(`commentInput-${postId}`);
  const content = input.value.trim();
  if (!content) return alert("Write a comment!");

  try {
    const res = await fetch(`${API_URL}/comments/${postId}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ content }),
    });

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.message || "Failed to add comment");
    }

    const comment = await res.json();
    input.value = "";
    addCommentToUI(comment);
  } catch (err) {
    console.error("Add comment error:", err);
  }
}

async function loadComments(postId) {
  try {
    const res = await fetch(`${API_URL}/comments/${postId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      throw new Error("Failed to load comments");
    }

    const comments = await res.json();
    const container = document.getElementById(`comments-${postId}`);
    container.innerHTML = "";

    if (!comments.length) {
      container.innerHTML = `<p style="color: gray;">No comments yet</p>`;
      return;
    }

    comments.forEach((comment) => {
      container.appendChild(buildCommentElement(comment));
    });
  } catch (err) {
    console.error("Load comments error:", err);
  }
}

function buildCommentElement(comment) {
  const wrapper = document.createElement("div");
  wrapper.classList.add("comment-item");
  const avatar = comment.user_id?.avatar
    ? `${API_ORIGIN}${comment.user_id.avatar}`
    : DEFAULT_AVATAR;

  wrapper.innerHTML = `
    <img src="${avatar}" class="avatar-small" alt="${
    comment.user_id?.username || "User"
  }"/>
    <div>
      <span class="comment-username">${
        comment.user_id?.username || "Unknown User"
      }</span>
      <p class="comment-content">${comment.content}</p>
      <span class="comment-time">${new Date(
        comment.createdAt
      ).toLocaleString()}</span>
    </div>
  `;
  wrapper.dataset.postId = comment.post_id;
  return wrapper;
}

function addCommentToUI(comment) {
  const postId =
    typeof comment.post_id === "object" ? comment.post_id._id : comment.post_id;
  const container = document.getElementById(`comments-${postId}`);
  if (!container) return;

  container.appendChild(buildCommentElement(comment));
}

async function toggleLike(postId) {
  try {
    const res = await fetch(`${API_URL}/posts/${postId}/likes`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.message || "Unable to toggle like");
    }

    const data = await res.json();
    updateLikeUI(postId, data.liked, data.likesCount);
  } catch (err) {
    console.error("Like error:", err);
  }
}

function updateLikeUI(postId, liked, likesCount) {
  const button = document.querySelector(`[data-like-btn="${postId}"]`);
  const count = document.querySelector(`[data-like-count="${postId}"]`);
  if (button) {
    button.classList.toggle("liked", liked);
    button.textContent = liked ? "Unlike" : "Like";
  }
  if (count) {
    count.textContent = likesCount;
  }
}

function isFollowingUser(userId) {
  if (!currentUser || !currentUser.following) return false;
  return currentUser.following.some((id) => id === userId);
}

async function toggleFollow(userId) {
  const alreadyFollowing = isFollowingUser(userId);
  const method = alreadyFollowing ? "DELETE" : "POST";

  try {
    const res = await fetch(`${API_URL}/users/${userId}/follow`, {
      method,
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || "Follow request failed");
    }

    if (alreadyFollowing) {
      currentUser.following = currentUser.following.filter(
        (id) => id !== userId
      );
    } else {
      currentUser.following = [...(currentUser.following || []), userId];
    }

    updateFollowButtons(userId, !alreadyFollowing);
  } catch (err) {
    console.error("Follow error:", err);
    alert(err.message);
  }
}

function updateFollowButtons(userId, isFollowing) {
  document
    .querySelectorAll(`[data-follow-btn="${userId}"]`)
    .forEach((button) => {
      button.classList.toggle("following", isFollowing);
      button.textContent = isFollowing ? "Following" : "Follow";
    });
}

window.addComment = addComment;
window.toggleLike = toggleLike;
window.toggleFollow = toggleFollow;

