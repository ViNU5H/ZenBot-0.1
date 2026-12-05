// ======================================================
// GEMINI API KEY
// Paste your Gemini API key between the quotation marks.
// Do not share your key or upload it to GitHub.
// ======================================================
const API_KEY = "PASTE_YOUR_GEMINI_API_KEY_HERE";

// Gemini model
const MODEL = "gemini-3.5-flash-lite";

// Gemini API URL
const API_URL =
  `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

// Get elements from index.html
const form = document.querySelector("#form");
const input = document.querySelector("#input");
const messagesContainer = document.querySelector("#messages");
const sendButton = document.querySelector("#send");
const clearButton = document.querySelector("#clear");

// Store the conversation while the page is open
let conversation = [];

// Display a message on the page
function addMessage(role, text) {
  const welcome = document.querySelector("#welcome");

  if (welcome) {
    welcome.remove();
  }

  const row = document.createElement("div");

  row.className =
    role === "user"
      ? "flex justify-end"
      : "flex justify-start";

  const bubble = document.createElement("div");

const bubbleColor =
  role === "user"
    ? "bg-white text-black"
    : "bg-neutral-800 text-neutral-100";
    
  bubble.className = `
    ${bubbleColor}
    max-w-[85%]
    rounded-2xl
    px-4
    py-3
    whitespace-pre-wrap
    break-words
  `;

  // textContent prevents messages from being interpreted as HTML
  bubble.textContent = text;

  row.appendChild(bubble);
  messagesContainer.appendChild(row);

  row.scrollIntoView({
    behavior: "smooth",
    block: "nearest"
  });

  return row;
}

// Send the conversation to Gemini
async function getGeminiResponse() {
  const response = await fetch(API_URL, {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": API_KEY
    },

    body: JSON.stringify({
      contents: conversation.slice(-40)
    })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error?.message || "Could not connect to Gemini."
    );
  }

  const parts = data.candidates?.[0]?.content?.parts || [];

  const reply = parts
    .filter((part) => typeof part.text === "string")
    .map((part) => part.text)
    .join("\n");

  if (!reply) {
    throw new Error(
      "Gemini did not return a text response. Please try another message."
    );
  }

  return reply;
}

// Handle sending a message
form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const userMessage = input.value.trim();

  if (!userMessage || sendButton.disabled) {
    return;
  }

  if (API_KEY === "PASTE_YOUR_GEMINI_API_KEY_HERE") {
    addMessage(
      "assistant",
      "Please add your Gemini API key at the top of app.js."
    );
    return;
  }

  // Show the user's message
  addMessage("user", userMessage);

  // Add the message to Gemini's conversation format
  conversation.push({
    role: "user",
    parts: [{ text: userMessage }]
  });

  input.value = "";
  sendButton.disabled = true;
  clearButton.disabled = true;

  // Show a temporary loading message
  const loadingMessage = addMessage("assistant", "Thinking…");

  try {
    const reply = await getGeminiResponse();

    loadingMessage.remove();
    addMessage("assistant", reply);

    // Store Gemini's reply for the next message
    conversation.push({
      role: "model",
      parts: [{ text: reply }]
    });
  } catch (error) {
    loadingMessage.remove();

    addMessage(
      "assistant",
      `Sorry, something went wrong: ${error.message}`
    );

    // Remove the failed message from the conversation
    conversation.pop();
  } finally {
    sendButton.disabled = false;
    clearButton.disabled = false;
    input.focus();
  }
});

// Press Enter to send; Shift + Enter adds a new line
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});

// Start a new conversation
clearButton.addEventListener("click", () => {
  conversation = [];
  messagesContainer.innerHTML = "";

  addMessage(
    "assistant",
    "New conversation started. How can I help?"
  );

  input.focus();
});