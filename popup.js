const inputSection = document.getElementById("input-section");
const displaySection = document.getElementById("display-section");
const messageInput = document.getElementById("message");
const submitBtn = document.getElementById("submit");
const editBtn = document.getElementById("edit");
const savedValue = document.getElementById("saved-value");

// Load from localStorage on popup open
window.addEventListener("DOMContentLoaded", () => {
    // const storedMessage = localStorage.getItem("userMessage");
    chrome.storage.local.get("savedValue", (data) => {
        if (data.savedValue) {
            showSavedMessage("************************");
        }
    });
});

// Handle submit
submitBtn.addEventListener("click", () => {
    const value = messageInput.value.trim();
    if (value) {
        // localStorage.setItem("userMessage", value);
        chrome.storage.local.set({ savedValue: value }, () => {
            // console.log("Value saved:", value);
        });
        showSavedMessage("************************");
    }
});

// Handle edit
editBtn.addEventListener("click", () => {
    // const storedMessage = localStorage.getItem("userMessage") || "";
    chrome.storage.local.get("savedValue", (data) => {
        messageInput.value = data.savedValue;
    });
    inputSection.classList.remove("hidden");
    displaySection.classList.add("hidden");
});

// Helper function
function showSavedMessage(value) {
    savedValue.textContent = value;
    inputSection.classList.add("hidden");
    displaySection.classList.remove("hidden");
}
