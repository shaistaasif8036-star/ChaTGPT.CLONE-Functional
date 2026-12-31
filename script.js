const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const messages = document.getElementById("messages");
const sendBtn = document.getElementById("sendBtn");
const welcome = document.getElementById("welcome");
const newChatBtn = document.getElementById("newChat");
const chatHistory = document.getElementById("chatHistory");

let chats = JSON.parse(localStorage.getItem("chats")) || [];
let currentChatId = null;
let isLoading = false;

// Save chats
function saveChats() {
    localStorage.setItem("chats", JSON.stringify(chats));
}

// Display message
function addMessage(text, sender) {
    const message = document.createElement("div");

    message.className = "message " +
        (sender === "user" ? "user-message" : "ai-message");

    message.textContent = text;
    messages.appendChild(message);

    document.getElementById("chatArea").scrollTop =
        document.getElementById("chatArea").scrollHeight;

    return message;
}

// Create new chat
function createNewChat() {
    currentChatId = Date.now();

    const chat = {
        id: currentChatId,
        title: "New Chat",
        messages: []
    };

    chats.unshift(chat);

    saveChats();
    renderHistory();

    messages.innerHTML = "";
    welcome.style.display = "block";
}

// Render chat history
function renderHistory() {
    chatHistory.innerHTML = "";

    chats.forEach(chat => {
        const button = document.createElement("button");

        button.textContent = chat.title;
        button.onclick = () => openChat(chat.id);

        chatHistory.appendChild(button);
    });
}

// Open previous chat
function openChat(id) {
    const chat = chats.find(c => c.id === id);

    if (!chat) return;

    currentChatId = id;
    messages.innerHTML = "";

    welcome.style.display =
        chat.messages.length === 0 ? "block" : "none";

    chat.messages.forEach(msg => {
        addMessage(msg.text, msg.sender);
    });
}

// Send message
async function sendMessage(text) {

    if (!text.trim() || isLoading) return;

    if (!currentChatId) {
        createNewChat();
    }

    const chat = chats.find(c => c.id === currentChatId);

    if (!chat) return;

    isLoading = true;
    sendBtn.disabled = true;

    welcome.style.display = "none";

    chat.messages.push({
        text: text,
        sender: "user"
    });

    if (chat.title === "New Chat") {
        chat.title = text.slice(0, 25);
    }

    addMessage(text, "user");

    saveChats();
    renderHistory();

    const loadingMessage = addMessage(
        "AI is thinking...",
        "ai"
    );

    try {

        // Backend API connection
        const response = await fetch("/api/chat", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                message: text,
                history: chat.messages
            })
        });

        if (!response.ok) {
            throw new Error("Server connection failed");
        }

        const data = await response.json();

        if (!data.reply) {
            throw new Error("AI response not received");
        }

        loadingMessage.remove();

        chat.messages.push({
            text: data.reply,
            sender: "ai"
        });

        addMessage(data.reply, "ai");

        saveChats();

    } catch (error) {

        loadingMessage.textContent =
            "AI connection failed. Please connect the backend API.";

        console.error(error);

    } finally {

        isLoading = false;
        sendBtn.disabled = false;
        userInput.focus();

    }
}

// Form submit
chatForm.addEventListener("submit", function(e) {

    e.preventDefault();

    const text = userInput.value.trim();

    if (!text) return;

    userInput.value = "";

    sendMessage(text);

});

// Enter key
userInput.addEventListener("keydown", function(e) {

    if (e.key === "Enter" && !e.shiftKey) {

        e.preventDefault();

        chatForm.requestSubmit();

    }

});

// New Chat button
newChatBtn.addEventListener("click", function() {

    createNewChat();

    userInput.focus();

});

// Load previous chats
renderHistory();

if (chats.length > 0) {
    openChat(chats[0].id);
} else {
    createNewChat();
}