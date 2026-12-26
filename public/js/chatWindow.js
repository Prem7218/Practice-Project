"use strict";

import {
    loadPage,
    mergeMessages,
    sendGroupMessage
} from './groupMessages.js';

import getGroups from './api/getGroups.js';
import { propose, registerSourceNavigation } from './tasks.js';
import initializeSocketHandlers from './handlers/index.js';

const socket = io({

  autoConnect: false,
  reconnection: true,
  reconnectionAttempts: 10,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  randomizationFactor: 0.5,
  timeout: 10000

});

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
let activeConversationId = null;
let activeFilter = "all";

function mergeConversations(personalUsers, groups) {

    const personalChats = personalUsers.map(user => ({

        ...user,

        group: false,

        conversationId: `user:${user.id}`,

        messages: user.messages || [],

        unread: Number(user.unread || 0)

    }));


    const groupChats = groups.map(group => ({

        ...group,

        group: true,

        conversationId: `group:${group.id}`,

        messages: group.messages || [],

        unread: Number(group.unread || 0)

    }));


    const conversations = [

        ...personalChats,

        ...groupChats

    ];


    conversations.sort((a, b) => {

        const firstTime =
            Date.parse(a.lastMessageTime) || 0;

        const secondTime =
            Date.parse(b.lastMessageTime) || 0;

        return secondTime - firstTime;

    });


    return conversations;

}

async function loadConversations() {
  
  const [personal, groups] = await Promise.allSettled([
    
    fetch("/chat/users", {credentials: "include"}).then(async response => {
    
      const body = await response.json();
      const list = body.data?.users ?? body.data ?? body.users ?? body;
    
      if (!response.ok || body.status === false || !Array.isArray(list)) {
        throw new Error(body.message || "Could not load contacts");
      }
    
      return list;
    
    }),
    
    getGroups()
  
  ]);
  
  const people = personal.value ?? [];
  const joined = Array.isArray(groups.value) ? groups.value : [];
  
  users = mergeConversations(people, joined);
  
  activeConversationId = users[0]?.conversationId ?? null;
  
  renderUsers();

  renderMessages();

  resizeInput();

  if (!users.length) {
    
    chatTitle.textContent = "No conversations";
    chatStatus.textContent = "";
    headerAvatar.replaceChildren();
    chatMessages.replaceChildren();
  
  }
  for (const result of [personal, groups]) {
    
    if (result.status === "rejected") {
      usersList.prepend(createElement("div","empty-state",result.reason.message));
    }
  }
}

function getLastMessagePreview(user) {

    if (!user.lastMessage) {
      return user.group
        ? "Group created"
        : "Start a conversation";
    }


    if (user.isMyMessage) {
        return `You: ${user.lastMessage}`
    }


    if (user.group) {
        return `${user.lastSenderName}: ${user.lastMessage}`;
    }

    return user.lastMessage;
}

async function markMessagesAsRead(senderId) {

    try {

        const resp = await fetch(
            `/chat/messages/read/${senderId}`,
            {
                method: "PATCH"
            }
        );

        const data = await resp.json();

        if (!resp.ok || !data.status) {

            throw new Error(
                data.message || "Failed to mark messages as read"
            );

        }

        return data.data;

    } catch (error) {
        console.error("Read Status Error:", error);
        throw error;
    }

}

function formatLastSeen(lastSeen) {

    if (!lastSeen) return "Offline";

    const date = new Date(lastSeen);

    if (Number.isNaN(date.getTime())) {
        return "Offline";
    }

    const today = new Date();

    const yesterday = new Date();

    yesterday.setDate(today.getDate() - 1);

    const time = date.toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true
    });

    if (date.toDateString() === today.toDateString()) {

        return `Last seen today at ${time}`;

    }

    if (date.toDateString() === yesterday.toDateString()) {
      return `Last seen yesterday at ${time}`;
    }

    return `Last seen ${date.toLocaleDateString("en-IN")} at ${time}`;
}

function updateUserStatus(data) {

    const user = users.find(
        u => !u.group && Number(u.id) === Number(data.userId)
    );

    if (!user) return;

    user.online = Boolean(data.isOnline);

    if (data.lastSeen !== undefined) {

        user.lastSeen = data.lastSeen;

    }

    renderUsers();

    if (getActiveUser() === user) {

        renderMessages();

    }
}

async function receiveMessage(msg) {

    const user = users.find(
        u => !u.group && Number(u.id) === Number(msg.senderId)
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
        time: msg.createdAt,
        isRead: Boolean(msg.isRead),
        readAt: msg.readAt
    };

    user.messages.push(newMessage);

    const isChatOpen =
        activeConversationId === user.conversationId &&
        document.visibilityState === "visible" &&
        (
            window.innerWidth > 700 ||
            chatContainer.classList.contains("chat-open")
        );

    if (isChatOpen) {

        renderMessages();

        try {

            await markMessagesAsRead(user.id);

            newMessage.isRead = true;

            user.unread = 0;

        } catch (error) {

            user.unread = (user.unread || 0) + 1;

            console.error(error);

        }

    } else {

        user.unread = (user.unread || 0) + 1;

    }

    renderUsers();

}

// Receive Real-Time Group Messages

function receiveGroupMessage(row) {

    try {

        // Find the corresponding group

        const group = users.find(user =>

            user.conversationId === `group:${row.groupId}`

        );

        if (!group) return;


        // Prevent duplicate messages

        const added = mergeMessages(group, [row]);

        if (!added) return;


        // Check whether group conversation is open

        const isChatOpen =

            getActiveUser() === group &&

            document.visibilityState === "visible" &&

            (
                window.innerWidth > 700 ||
                chatContainer.classList.contains("chat-open")
            );


        // Update unread count

        if (!row.isMine && !isChatOpen) {

            group.unread = (group.unread || 0) + 1;

        }


        // Update latest message details

        const latest = group.messages.at(-1);

        group.lastMessage = latest.text;

        group.lastMessageTime = latest.time;

        group.lastSenderName = latest.sender;

        group.lastSenderId = latest.senderId;

        group.isMyMessage = latest.type === "sent";


        // Render active group conversation

        if (getActiveUser() === group) {

            renderMessages();

        }


        // Update conversation sidebar

        renderUsers();

    } catch (error) {

        console.error(
            "Receive Group Message Error:",
            error
        );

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
  return users.find((user) => user.conversationId === activeConversationId);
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
    const matchesSearch = 
    user.name.toLowerCase().includes(search) ||
    user.email?.toLowerCase().includes(search);

    const matchesFilter =
      activeFilter === "all" ||
      (activeFilter === "unread" && user.unread > 0) ||
      (activeFilter === "groups" && user.group);

    return matchesSearch && matchesFilter;
  });

  filteredUsers.sort((a, b) => {
    const timeA = Date.parse(a.messages.at(-1)?.time || a.lastMessageTime) || 0;

    const timeB = Date.parse(b.messages.at(-1)?.time || b.lastMessageTime) || 0;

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
    userItem.dataset.id = user.conversationId;

    if (user.conversationId === activeConversationId) {
      userItem.classList.add("active");
    }

    const avatar = createAvatar(user);

    const userInfo = createElement("div", "user-info");

    const name = createElement("span", "user-name", user.name);

    const lastMessage = user.messages.at(-1);

    const preview = lastMessage
      ? (lastMessage.type === "sent" ? "You: " : "") + lastMessage.text
      : getLastMessagePreview(user);
    const previewTime = lastMessage?.time || user.lastMessageTime;

    const messagePreview = createElement("span", "last-message", preview);

    userInfo.append(name, messagePreview);

    const userMeta = createElement("div", "user-meta");

    if (previewTime) {

      const time = createElement(
        "span",
        "last-time",
        formatTime(previewTime),
      );

      userMeta.appendChild(time);
    }

    if (user.unread > 0) {
      const unread = createElement("span", "unread-count", user.unread);

      userMeta.appendChild(unread);
    }

    userItem.append(avatar, userInfo, userMeta);

    userItem.addEventListener("click", () => {
      selectUser(user.conversationId);
    });

    usersList.appendChild(userItem);
  });
}

/*  ========================================
                  Select User
    ======================================== */

async function selectUser(conversationId) {

    activeConversationId = conversationId;

    const user = getActiveUser();

    if (!user) return;

    chatContainer.classList.add("chat-open");

    renderUsers();
    renderMessages();
    resizeInput();

    if (window.innerWidth > 700) {

        messageInput.focus();

    }

    // Group read receipts are not implemented yet

    if (user.group) {
      await showHistory(user);
      return;
    }

    try {

        await markMessagesAsRead(user.id);

        user.unread = 0;

        user.messages.forEach(message => {

            if (message.type === "received") {

                message.isRead = true;

            }

        });

        renderUsers();

        if (activeConversationId === conversationId) {

            renderMessages();

        }

    } catch (error) {

        console.error(
            "Could not update read status:",
            error
        );

    }

}

// Load Group Message History

async function showHistory(group, older = false) {

    const pending = loadPage(group, older);

    // Display loading state

    if (getActiveUser() === group) {

        renderMessages(older);

    }

    // Wait for API response

    await pending;

    // Update currently active conversation

    if (getActiveUser() === group) {

        renderMessages(older);

    }

    // Update sidebar

    renderUsers();

}

/*  ========================================
          Render Individual Chat
    ======================================== */

function renderMessages(keepPosition = false) {
  const user = getActiveUser();

  if (!user) return;

  chatTitle.textContent = user.name;

  chatStatus.textContent = user.group
    ? user.memberCount + " members · " + user.role
    : user.online
        ? "Online"
        : formatLastSeen(user.lastSeen);

  chatStatus.classList.toggle("online", user.online && !user.group);

  headerAvatar.replaceChildren(createAvatar(user));

  const oldHeight = chatMessages.scrollHeight;

  const oldTop = chatMessages.scrollTop;

  chatMessages.replaceChildren();


  // Group Message Pagination

  if (
      user.group &&
      (user.before || user.loading || user.error)
  ) {

      const button = createElement(

          "button",

          "dialog-button",

          user.loading
              ? "Loading messages..."
              : user.error
                  ? user.error + " · Retry"
                  : "Load older messages"

      );

      button.type = "button";

      button.disabled = Boolean(user.loading);

      button.onclick = () => {

          showHistory(
              user,
              user.error ? user.retryOlder : true
          );

      };

      chatMessages.appendChild(button);

  }

  if (user.messages.length === 0) {
    chatMessages.appendChild(
      createElement(
        "div",
        "empty-state",
        user.group ? "Send the first message to this group." : "Start a conversation with " + user.name,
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
    messageContainer.dataset.messageId = message.messageId;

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

    if (message.type === "sent") {
        const readStatus = createElement(

            "span",

            message.isRead
                ? "message-tick read"
                : "message-tick unread",

            message.isRead ? "✓✓" : "✓"

        );

        timestamp.appendChild(readStatus);
    }

    const taskButton = createElement('button', 'task-trigger', '+ Task');
    taskButton.type = 'button';
    taskButton.setAttribute('aria-label', 'Propose a task from this message');
    taskButton.onclick = () => propose(user, message);
    timestamp.append(taskButton);
    content.append(messageBubble, timestamp);

    messageContainer.appendChild(content);

    chatMessages.appendChild(messageContainer);
  });

  if (keepPosition) {
    chatMessages.scrollTop =
      oldTop +
      chatMessages.scrollHeight -
      oldHeight;
  } else {
      scrollToLatest();
  }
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

  isSending = true;
  sendButton.disabled = true;

  try {
    
    // Group Message

    if (user.group) {

        const saved = await sendGroupMessage(
            user.id,
            text
        );

        receiveGroupMessage(saved);

        if (
            getActiveUser() === user &&
            messageInput.value.trim() === text
        ) {

            messageInput.value = "";

            messageInput.focus();

        }

        return;
    }

    const saveMsg = await saveMessage(user.id, text);

    const newMessage = {
        messageId: saveMsg.messageId,
        type: "sent",
        text: saveMsg.message,
        time: saveMsg.createdAt,
        isRead: Boolean(saveMsg.isRead),
        readAt: saveMsg.readAt
    };

    user.messages.push(newMessage);

    if(getActiveUser() === user) {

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
    !user;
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

/*  ========================================
                Create New Group
    ======================================== */

const groupDialog = document.getElementById("groupDialog");
const groupForm = document.getElementById("groupForm");
const groupName = document.getElementById("groupName");
const cancelGroup = document.getElementById("cancelGroup");
const submitGroup = groupForm.querySelector('[type="submit"],button:not([type]):not(#cancelGroup)');

groupName.maxLength = 100;
groupName.required = true;
cancelGroup.type = "button";

const fields = createElement("div", "group-fields");
fields.style.cssText = "display:grid;gap:10px;margin:12px 0;min-width:0";

const description = document.getElementById("groupDescription") || createElement("textarea");
description.maxLength = 500;

if (!description.isConnected) {
  description.id = "groupDescription";
  description.placeholder = "Description (optional)";
  description.setAttribute("aria-label", "Group description");
  description.rows = 2;
  fields.append(description);
}

const memberSearch = createElement("input");
memberSearch.type = "search";
memberSearch.placeholder = "Search people";
memberSearch.setAttribute("aria-label", "Search people");

const chips = createElement("div");
chips.style.cssText = "display:flex;flex-wrap:wrap;gap:6px";

const choices = createElement("div");
choices.style.cssText = "max-height:24vh;overflow:auto";

const feedback = createElement("div");
feedback.setAttribute("role", "alert");
const count = createElement("strong");
fields.append(count, memberSearch, chips, choices, feedback);
(groupName.closest("label") || groupName).after(fields);
groupDialog.style.maxHeight = "90dvh";
groupDialog.style.overflowY = "auto";
const selected = new Set();
let creating = false;

function renderMembers() {

  chips.replaceChildren();
  choices.replaceChildren();
  count.textContent = "Members selected · " + selected.size;

  const search = memberSearch.value.trim().toLowerCase();

  for (const person of users.filter(u => !u.group)) {

    const id = Number(person.id);

    if (selected.has(id)) {
      const chip = createElement("button", "member-chip", person.name + " ×");
      chip.type = "button";
      chip.setAttribute("aria-label", "Remove " + person.name);
      chip.onclick = () => { selected.delete(id); renderMembers(); };
      chips.append(chip);
    }

    if (!person.name.toLowerCase().includes(search)) continue;

    const row = createElement("label");
    row.style.cssText = "display:flex;align-items:center;gap:10px;padding:8px;cursor:pointer";

    const check = createElement("input");

    check.type = "checkbox";
    check.style.width = "auto";
    check.checked = selected.has(id);
    check.onchange = () => {

      if (check.checked) selected.add(id);
      else selected.delete(id);

      renderMembers();
      choices.querySelector('[data-member="' + id + '"]')?.focus();

    };

    check.dataset.member = id;
    row.append(check, document.createTextNode(person.name));
    choices.append(row);
  }

  if (!choices.childElementCount) choices.textContent = "No matching contacts";

}

document.getElementById("createGroupButton").onclick = () => {
  groupForm.reset();
  selected.clear();
  feedback.textContent = "";
  renderMembers();
  groupDialog.showModal();
  groupName.focus();
};

memberSearch.oninput = renderMembers;

cancelGroup.onclick = () => groupDialog.close();

groupDialog.addEventListener("cancel", event => {
  if (creating) event.preventDefault();
});

// POST and socket notifications use groupId/groupName. GET uses id/name.
function addGroup(raw) {

  const id = Number(raw?.groupId ?? raw?.id);
  const name = raw?.groupName ?? raw?.name;

  if (!Number.isSafeInteger(id) || id <= 0 || !name) {
    throw new Error("Missing group details. Refresh the list before retrying.");
  }

  const conversationId = "group:" + id;
  const existing = users.find(item => item.conversationId === conversationId);

  if (existing) return existing;
  const item = {
    ...raw, id, name, conversationId, group: true,
    messages: [], unread: 0, lastMessage: "",
    lastMessageTime: raw.createdAt || new Date().toISOString()
  };

  users.unshift(item);
  renderUsers();
  return item;
}

socket.on("group-created", raw => {
  try { addGroup(raw); }
  catch (error) { console.error("Group notification:", error); }
});

groupForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (creating) return;

  const groupTitle = groupName.value.trim();

  if (!groupTitle || !selected.size) {
    feedback.textContent = "Enter a group name and select at least one contact.";
    return;
  }

  creating = true;
  fields.inert = true;

  groupName.readOnly = cancelGroup.disabled = true;

  if (submitGroup) submitGroup.disabled = true;

  feedback.textContent = "Creating group…";

  try {
    const response = await fetch("/groups", {
      method: "POST", credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        groupName: groupTitle, description: description.value.trim(), members: [...selected]
      })
    });

    const result = await response.json();
    if (!response.ok || result.status === false || result.success === false) {
      throw new Error(result.message || "Unable to create group");
    }

    const group = addGroup(result.data?.group ?? result.group ?? result.data);

    groupDialog.close();
    searchInput.value = "";
    setFilter("groups");
    await selectUser(group.conversationId);

  } catch (error) {

    feedback.textContent = error.message;

  } finally {

    creating = false;
    fields.inert = false;
    groupName.readOnly = cancelGroup.disabled = false;
    if (submitGroup) submitGroup.disabled = false;

  }
});

/*  ========================================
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

registerSourceNavigation(async source => {
  const chat = users.find(u => (source.kind === 'group' ? u.conversationId : u.directConversationId) === source.conversationId);
  if (!chat) throw new Error('Reload chat to locate this conversation.');
  await selectUser(chat.conversationId);
  while (chat.group && !chat.error && chat.before && !chat.loading &&
         !chat.messages.some(m => Number(m.messageId) === source.messageId)) {
    const previous = chat.before;
    await showHistory(chat,true);
    if (chat.before === previous) break;
  }
  const target = chatMessages.querySelector('[data-message-id="' + source.messageId + '"]');
  if (!target || getActiveUser() !== chat || chat.error) throw new Error('Could not locate the message. Refresh the chat.');
  return () => requestAnimationFrame(() => {
    target.tabIndex = -1;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'center'});
  });
});
await loadConversations();


// Load initially selected group's history

if (getActiveUser()?.group) {

    await showHistory(getActiveUser());

}


// Initialize Socket.IO handlers

initializeSocketHandlers(socket, {

    receiveMessage,

    updateUserStatus,

    getUsers: () => users.filter(user => !user.group),

    renderUsers,

    renderMessages,

    getActiveUser

});


// Receive real-time group messages

socket.on("new-group-message", receiveGroupMessage);


// Reload history after reconnection

socket.io.on("reconnect", () => {

    const current = getActiveUser();

    if (current?.group) {

        showHistory(current);

    }

});


socket.connect();
