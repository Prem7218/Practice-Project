"use strict";

const chatContainer = document.getElementById("chatContainer");
const chatForm = document.getElementById("chatForm");
const messageInput = document.getElementById("messageInput");
const chatMessages = document.getElementById("chatMessages");
const chatTitle = document.getElementById("chatTitle");
const chatStatus = document.getElementById("chatStatus");
const usersList = document.getElementById("usersList");
const searchInput = document.getElementById("searchInput");
const headerAvatar = document.getElementById("headerAvatar");
const sendButton = document.getElementById("sendButton");
let isSending = false;

let users = [];
let activeUserId = null;
let activeFilter = "all";

function updateUserStatus(data) {

    const user = users.find(
        u => Number(u.id) === Number(data.userId)
    );

    if (!user) return;

    user.online = Boolean(data.isOnline);
    user.lastSeen = data.lastSeen;

    renderUsers();

    if (getActiveUser()?.id === user.id) {

        renderMessages();

    }
}

function receiveMessage(msg) {

    const user = users.find(
        u => Number(u.id) === Number(msg.senderId)
    );

    if (!user) return;

    const alreadyExists = user.messages.some(
        m => Number(m.messageId) === Number(msg.messageId)
    );

    if (alreadyExists) return;

    const newMessage = {

        messageId: msg.messageId,
        type: "received",
        text: msg.message,
        time: msg.createdAt

    };

    user.messages.push(newMessage);

    if (getActiveUser()?.id === user.id) {

        renderMessages();

    } else {

        user.unread = (user.unread || 0) + 1;

    }

    renderUsers();
}

const protocol =
  window.location.protocol === 'https:'
    ? 'wss:'
    : 'ws:';

const socket = new WebSocket(
  `${protocol}//${window.location.host}`
);

socket.addEventListener('open', () => {

    console.log('WebSocket connected successfully');

});

socket.addEventListener('message', (event) => {

    try {

        const data = JSON.parse(event.data);

        console.log('Server Message:', data);

        switch (data.type) {

            case 'connection':
                console.log(data.message);
                break;

            case 'new-message':
                receiveMessage(data.data);
                break;

            case 'user-status':
                updateUserStatus(data.data);
                break;

            default:
                console.log('Unknown event:', data.type);
        }

    } catch (error) {

        console.error('WebSocket Message Error:', error);

    }
});

socket.addEventListener('close', (event) => {

    console.log('WebSocket disconnected');

    console.log('Close Code:', event.code);

    console.log('Reason:', event.reason);

    console.log('Was Clean:', event.wasClean);

});

socket.addEventListener('error', (error) => {

    console.error('WebSocket Error:', error);

});

async function loadUsers() {
  try {
    const resp = await fetch("/chat/users");
    const data = await resp.json();

    if (!resp.ok || !data.status) {
      throw new Error(data.message || "Failed to fetch users");
    }

    users = data.data;

    activeUserId = users[0]?.id ?? null;

    renderUsers();
    renderMessages();
    resizeInput();

    if (activeUserId === null) {
      chatTitle.textContent = "No conversations";
      chatStatus.textContent = "";
      headerAvatar.replaceChildren();
      chatMessages.replaceChildren();
    }

  } catch (error) {
    console.error("Load Users Error:", error);
  }
}

async function saveMessage(receiverId, message) {
  try {
    const resp = await fetch(`/chat/messages/${receiverId}`, {
      method: 'POST',

      headers: {
        'Content-Type': 'application/json',
      },

      body: JSON.stringify({ message })
    });

    const data = await resp.json();

    if (!resp.ok || !data.status) {
      throw new Error(data.message || "Failed to send message");
    }

    return data.data;
    
  } catch (error) {
    console.error("Could not save messages:", error);
    throw error;
  }
}

/*  ========================================
      Helper Functions
    ======================================== */

function createElement(tag, className, text) {
  const element = document.createElement(tag);

  if (className) {
    element.className = className;
  }

  if (text !== undefined) {
    element.textContent = text;
  }

  return element;
}

function getActiveUser() {
  return users.find((user) => user.id === activeUserId);
}

function formatTime(time) {
  return new Date(time).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function formatDate(time) {
  const date = new Date(time);
  const today = new Date();

  if (date.toDateString() === today.toDateString()) {
    return "Today";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function scrollToLatest() {
  requestAnimationFrame(() => {
    chatMessages.scrollTop = chatMessages.scrollHeight;
  });
}

function getInitials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

/*  ========================================
      Create User Avatar
    ======================================== */

function createAvatar(user, showStatus = true) {
  const wrapper = createElement("div", "avatar-wrapper");

  const avatar = createElement(
    "span",
    "user-avatar",
    user.avatar || getInitials(user.name),
  );

  avatar.style.backgroundColor = user.background;
  avatar.style.color = user.color;

  wrapper.appendChild(avatar);

  if (showStatus && user.online && !user.group) {
    const onlineDot = createElement("span", "online-dot");

    wrapper.appendChild(onlineDot);
  }

  return wrapper;
}

/*  ========================================
      Render Users List
    ======================================== */

function renderUsers() {
  usersList.replaceChildren();

  const search = searchInput.value.toLowerCase().trim();

  const filteredUsers = users.filter((user) => {
    const matchesSearch = user.name.toLowerCase().includes(search);

    const matchesFilter =
      activeFilter === "all" ||
      (activeFilter === "unread" && user.unread > 0) ||
      (activeFilter === "groups" && user.group);

    return matchesSearch && matchesFilter;
  });

  filteredUsers.sort((a, b) => {
    const timeA = Date.parse(a.messages.at(-1)?.time) || 0;

    const timeB = Date.parse(b.messages.at(-1)?.time) || 0;

    return timeB - timeA;
  });

  if (!filteredUsers.length) {
    usersList.appendChild(
      createElement("div", "empty-state", "No conversations found."),
    );

    return;
  }

  filteredUsers.forEach((user) => {
    const userItem = createElement("button", "user-item");

    userItem.type = "button";
    userItem.dataset.id = user.id;

    if (user.id === activeUserId) {
      userItem.classList.add("active");
    }

    const avatar = createAvatar(user);

    const userInfo = createElement("div", "user-info");

    const name = createElement("span", "user-name", user.name);

    const lastMessage = user.messages.at(-1);

    let preview = "Start a conversation";

    if (lastMessage) {
      preview = (lastMessage.type === "sent" ? "You: " : "") + lastMessage.text;
    }

    const messagePreview = createElement("span", "last-message", preview);

    userInfo.append(name, messagePreview);

    const userMeta = createElement("div", "user-meta");

    if (lastMessage) {
      const time = createElement(
        "span",
        "last-time",
        formatTime(lastMessage.time),
      );

      userMeta.appendChild(time);
    }

    if (user.unread > 0) {
      const unread = createElement("span", "unread-count", user.unread);

      userMeta.appendChild(unread);
    }

    userItem.append(avatar, userInfo, userMeta);

    userItem.addEventListener("click", () => {
      selectUser(user.id);
    });

    usersList.appendChild(userItem);
  });
}

/* ========================================
           Select User
        ======================================== */

function selectUser(userId) {
  activeUserId = userId;

  const user = getActiveUser();

  if (!user) return;

  user.unread = 0;

  chatContainer.classList.add("chat-open");

  renderUsers();
  renderMessages();
  resizeInput();

  if (window.innerWidth > 700) {
    messageInput.focus();
  }
}

/* ========================================
           Render Individual Chat
        ======================================== */

function renderMessages() {
  const user = getActiveUser();

  if (!user) return;

  chatTitle.textContent = user.name;

  chatStatus.textContent = user.group
    ? "Group conversation"
    : user.online
      ? "Online"
      : "Offline";

  chatStatus.classList.toggle("online", user.online && !user.group);

  headerAvatar.replaceChildren(createAvatar(user));

  chatMessages.replaceChildren();

  if (user.messages.length === 0) {
    chatMessages.appendChild(
      createElement(
        "div",
        "empty-state",
        "Start a conversation with " + user.name,
      ),
    );

    return;
  }

  let previousDate = "";

  user.messages.forEach((message) => {
    const currentDate = formatDate(message.time);

    if (previousDate !== currentDate) {
      const dateDivider = createElement("div", "date-divider", currentDate);

      chatMessages.appendChild(dateDivider);

      previousDate = currentDate;
    }

    const messageContainer = createElement(
      "div",
      "message-container " + message.type,
    );

    if (message.type === "received") {
      const avatarUser = {
        ...user,
        avatar: message.sender ? getInitials(message.sender) : user.avatar,
      };

      messageContainer.appendChild(createAvatar(avatarUser, false));
    }

    const content = createElement("div", "message-content");

    if (user.group && message.type === "received" && message.sender) {
      content.appendChild(createElement("div", "sender-name", message.sender));
    }

    const messageBubble = createElement(
      "div",
      "message " + message.type,
      message.text,
    );

    const timestamp = createElement(
      "div",
      "timestamp",
      formatTime(message.time),
    );

    content.append(messageBubble, timestamp);

    messageContainer.appendChild(content);

    chatMessages.appendChild(messageContainer);
  });

  scrollToLatest();
}

/*  ========================================
      Send Message
    ======================================== */

chatForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const text = messageInput.value.trim();

  if (!text) return;

  const user = getActiveUser();

  if (!user || isSending) return;

  if (user.group) {
    alert("Group messaging is not implemented yet.");
    return;
  }

  isSending = true;
  sendButton.disabled = true;

  try {
    const saveMsg = await saveMessage(user.id, text);

    const newMessage = {
      messageId: saveMsg.messageId,
      type: "sent",
      text: saveMsg.message,
      time: saveMsg.createdAt,
    };

    user.messages.push(newMessage);

    if(getActiveUser()?.id === user.id) {

      if(messageInput.value.trim() === text) {
        messageInput.value = "";
      }

      renderMessages();
      messageInput.focus();
    }

    renderUsers();

  }
  catch (error) {
    console.error("Send Message Error:", error);
    alert(error.message || "Failed to send message");

  } finally {
    isSending = false;
    resizeInput();
  }
});

/*  ========================================
      Auto Resize & Enter Key
    ======================================== */

function resizeInput() {
  const user = getActiveUser();

  messageInput.style.height = "auto";

  messageInput.style.height = 
    Math.min(messageInput.scrollHeight, 120) + "px";

  sendButton.disabled =
    isSending ||
    !messageInput.value.trim() ||
    !user ||
    user.group;
}

messageInput.addEventListener("input", resizeInput);

messageInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault();

    chatForm.requestSubmit();
  }
});

searchInput.addEventListener("input", renderUsers);

/*  ========================================
      Conversation Filters
    ======================================== */

function setFilter(filter) {
  activeFilter = filter;

  document.querySelectorAll(".filter-button").forEach((button) => {
    button.classList.toggle("active", button.dataset.filter === filter);
  });

  document
    .getElementById("navChats")
    .classList.toggle("active", filter !== "groups");

  document
    .getElementById("navGroups")
    .classList.toggle("active", filter === "groups");

  renderUsers();
}

document.querySelectorAll(".filter-button").forEach((button) => {
  button.addEventListener("click", () => {
    setFilter(button.dataset.filter);
  });
});

document.getElementById("navChats").addEventListener("click", () => {
  setFilter("all");
});

document.getElementById("navGroups").addEventListener("click", () => {
  setFilter("groups");
});

/* ========================================
           Dark Mode / Light Mode
        ======================================== */

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;

  try {
    localStorage.setItem("orbit-theme", theme);
  } catch (error) {
    console.error(error);
  }
}

try {
  const savedTheme = localStorage.getItem("orbit-theme");

  applyTheme(savedTheme || "light");
} catch (error) {
  applyTheme("light");
}

document.querySelectorAll(".theme-toggle").forEach((button) => {
  button.addEventListener("click", () => {
    const currentTheme = document.documentElement.dataset.theme;

    applyTheme(currentTheme === "dark" ? "light" : "dark");
  });
});

/* ========================================
           Emoji Picker
        ======================================== */

const emojiButton = document.getElementById("emojiButton");
const emojiMenu = document.getElementById("emojiMenu");

const emojis = [
  "😀",
  "😂",
  "😍",
  "👍",
  "❤️",
  "🔥",
  "🎉",
  "😊",
  "🚀",
  "🙌",
  "🤔",
  "😎",
  "🙏",
  "💯",
  "👋",
  "✨",
  "👏",
  "🤝",
  "💬",
  "✅",
];

emojis.forEach((emoji) => {
  const button = createElement("button", "", emoji);

  button.type = "button";

  button.addEventListener("click", () => {
    messageInput.setRangeText(
      emoji,
      messageInput.selectionStart,
      messageInput.selectionEnd,
      "end",
    );

    emojiMenu.classList.remove("show");

    resizeInput();

    messageInput.focus();
  });

  emojiMenu.appendChild(button);
});

emojiButton.addEventListener("click", () => {
  emojiMenu.classList.toggle("show");
});

document.addEventListener("click", (event) => {
  if (!event.target.closest(".emoji-container")) {
    emojiMenu.classList.remove("show");
  }
});

/* ========================================
           Create New Group
        ======================================== */

const groupDialog = document.getElementById("groupDialog");
const groupForm = document.getElementById("groupForm");
const groupName = document.getElementById("groupName");

document.getElementById("createGroupButton").addEventListener("click", () => {
  groupName.value = "";

  groupDialog.showModal();
});

document.getElementById("cancelGroup").addEventListener("click", () => {
  groupDialog.close();
});

groupForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const name = groupName.value.trim();

  if (!name) return;

  const group = {
    id: "group-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8),

    name: name,
    avatar: getInitials(name),
    background: "#e9dfff",
    color: "#744bb5",
    online: false,
    group: true,
    unread: 0,
    messages: [],
  };

  users.push(group);

  groupDialog.close();

  searchInput.value = "";

  setFilter("groups");

  selectUser(group.id);
});

/* ========================================
           Conversation Information
        ======================================== */

const infoDialog = document.getElementById("infoDialog");

document.getElementById("infoButton").addEventListener("click", () => {

  const user = getActiveUser();

  if (!user) return;

  document.getElementById("infoName").textContent = user.name;

  document.getElementById("infoDetails").textContent =
    (user.group ? "Group" : "Personal") +
    " conversation · " +
    user.messages.length +
    " messages loaded.";

  infoDialog.showModal();
});

document.getElementById("closeInfo").addEventListener("click", () => {
  infoDialog.close();
});

document.getElementById("clearChat").addEventListener("click", () => {
  if (confirm("Do you want to clear this conversation?")) {
    getActiveUser().messages = [];

    renderMessages();
    renderUsers();

    infoDialog.close();
  }
});

document.getElementById("backButton").addEventListener("click", () => {
  chatContainer.classList.remove("chat-open");
});

window.addEventListener("DOMContentLoaded", loadUsers);
