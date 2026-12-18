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

const storageKey = "orbit-chat-conversations";

/* ========================================
    Demo Users & Messages
  ======================================== */

window.addEventListener('DOMContentLoaded', async () => {
  const resp = await fetch('/chat/users');
  const data = await resp.json();

  console.log(data);
});

function demoTime(hour, minute) {
  const date = new Date();

  date.setHours(hour, minute, 0, 0);

  return date.toISOString();
}

const defaultUsers = [
  {
    id: 1,
    name: "Alex Morgan",
    avatar: "AM",
    background: "#dce7ff",
    color: "#3c5caa",
    online: true,
    group: false,
    unread: 0,
    messages: [
      {
        text: "Hey! How's the project going?",
        type: "received",
        time: demoTime(10, 30),
      },
      {
        text: "Going great! Just finished building our new chat application.",
        type: "sent",
        time: demoTime(10, 31),
      },
      {
        text: "That sounds amazing!",
        type: "received",
        time: demoTime(10, 32),
      },
      {
        text: "Let's test the messaging flow together.",
        type: "received",
        time: demoTime(10, 33),
      },
      {
        text: "Absolutely! I'll share the update soon.",
        type: "sent",
        time: demoTime(10, 34),
      },
    ],
  },
  {
    id: 2,
    name: "Sarah Wilson",
    avatar: "SW",
    background: "#fce1ef",
    color: "#bd4485",
    online: true,
    group: false,
    unread: 2,
    messages: [
      {
        text: "Thank you so much!",
        type: "received",
        time: demoTime(9, 42),
      },
    ],
  },
  {
    id: 3,
    name: "Development Team",
    avatar: "DT",
    background: "#e9dfff",
    color: "#744bb5",
    online: false,
    group: true,
    unread: 3,
    messages: [
      {
        sender: "John",
        text: "The backend is ready!",
        type: "received",
        time: demoTime(10, 20),
      },
      {
        sender: "Sarah",
        text: "Great work, team!",
        type: "received",
        time: demoTime(10, 21),
      },
    ],
  },
  {
    id: 4,
    name: "John Parker",
    avatar: "JP",
    background: "#dcf4e6",
    color: "#24845a",
    online: false,
    group: false,
    unread: 0,
    messages: [
      {
        text: "See you tomorrow!",
        type: "received",
        time: demoTime(9, 30),
      },
    ],
  },
  {
    id: 5,
    name: "Emma Davis",
    avatar: "ED",
    background: "#ffe7d3",
    color: "#bd723b",
    online: false,
    group: false,
    unread: 0,
    messages: [
      {
        text: "Can you review the new design?",
        type: "received",
        time: demoTime(8, 45),
      },
    ],
  },
];

/* ========================================
           Local Storage
        ======================================== */

let users = defaultUsers;

try {
  const savedUsers = JSON.parse(localStorage.getItem(storageKey));

  if (
    Array.isArray(savedUsers) &&
    savedUsers.length > 0 &&
    savedUsers.every(
      (user) =>
        user.id &&
        typeof user.name === "string" &&
        Array.isArray(user.messages),
    )
  ) {
    users = savedUsers;
  }
} catch (error) {
  console.error("Could not load conversations:", error);
}

let activeUserId = users[0].id;
let activeFilter = "all";

function saveMessages() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(users));
  } catch (error) {
    console.error("Could not save messages:", error);
  }
}

/* ========================================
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

/* ========================================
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

/* ========================================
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

  saveMessages();
  renderUsers();
  renderMessages();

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
      ? "Online · demo"
      : "Offline · demo";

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

/* ========================================
           Send Message
        ======================================== */

chatForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const text = messageInput.value.trim();

  if (!text) return;

  const user = getActiveUser();

  if (!user) return;

  const newMessage = {
    type: "sent",
    text: text,
    time: new Date().toISOString(),
  };

  user.messages.push(newMessage);

  saveMessages();

  messageInput.value = "";

  resizeInput();

  renderUsers();
  renderMessages();

  messageInput.focus();
});

/* ========================================
           Auto Resize & Enter Key
        ======================================== */

function resizeInput() {
  messageInput.style.height = "auto";

  messageInput.style.height = Math.min(messageInput.scrollHeight, 120) + "px";

  sendButton.disabled = !messageInput.value.trim();
}

messageInput.addEventListener("input", resizeInput);

messageInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault();

    chatForm.requestSubmit();
  }
});

/* ========================================
           Search Users
        ======================================== */

searchInput.addEventListener("input", renderUsers);

/* ========================================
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

  saveMessages();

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

  document.getElementById("infoName").textContent = user.name;

  document.getElementById("infoDetails").textContent =
    (user.group ? "Group" : "Personal") +
    " conversation · " +
    user.messages.length +
    " messages stored locally.";

  infoDialog.showModal();
});

document.getElementById("closeInfo").addEventListener("click", () => {
  infoDialog.close();
});

document.getElementById("clearChat").addEventListener("click", () => {
  if (confirm("Do you want to clear this conversation?")) {
    getActiveUser().messages = [];

    saveMessages();
    renderMessages();
    renderUsers();

    infoDialog.close();
  }
});

/* ========================================
           Mobile Navigation
        ======================================== */

document.getElementById("backButton").addEventListener("click", () => {
  chatContainer.classList.remove("chat-open");
});

/* ========================================
           Initialize Application
        ======================================== */

renderUsers();
renderMessages();
resizeInput();
