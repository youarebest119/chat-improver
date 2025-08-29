console.log("✅ Gmail Extension Loaded!");

window.addEventListener("load", () => {
    const div = document.createElement("div");
    div.innerHTML = `
   <style>
    /* Floating box container */
    .list p {
        cursor: pointer;
        background-color: transparent;
        outline: none;
        padding: 4px;
        border: 1px solid #0000001A;
    }
    .chat-box * {
        box-sizing: border-box;
    }
    .chat-box {
      position: fixed;
      bottom: 20px;
      right: 20px;
      width: 50px;
      background: #fff;
      border: 1px solid #ccc;
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      overflow: hidden;
      z-index: 10000;
      transition: 200ms ease-in-out;
      height: 50px;
      font-family: sans-serif;
    }

    .chat-header {
      background: #3377FF;
      color: #fff;
      padding: 10px;
      text-align: center;
      cursor: pointer;
      user-select: none;
    }

    .chat-content {
      max-height: 0;
      overflow: auto;
      transition: max-height 0.3s ease;
      padding: 0 10px;
    }
    .chat-box.open {
        height: 280px;
        width: 280px;
    }
    .chat-box.open .chat-content {
      max-height: 230px;
      padding: 10px;
    }

    .chat-input {
      display: flex;
      margin-top: 10px;
    }

    .chat-input input {
      flex: 1;
      padding: 6px;
      border: 1px solid #ccc;
      border-radius: 6px 0 0 6px;
      outline: none;
    }

    .chat-input button {
      padding: 6px 12px;
      border: none;
      background: #3377FF;
      color: #fff;
      border-radius: 0 6px 6px 0;
      cursor: pointer;
      transition: background 0.2s;
      position: relative;
    }

    .chat-input button.loading {
      pointer-events: none;
      opacity: 0.7;
    }

    .chat-input button.loading::after {
      content: '';
      position: absolute;
      top: 50%;
      left: 50%;
      width: 14px;
      height: 14px;
      margin: -7px 0 0 -7px;
      border: 2px solid #fff;
      border-top: 2px solid transparent;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
   </style>

   <div class="chat-box" id="chatBox">
     <div class="chat-header">💬</div>
     <div class="chat-content">
       <div class="chat-input">
         <textarea style="display: none;" type="text" placeholder="Type a message..." rows="10"></textarea>
         <div contenteditable placeholder="Do" id="message" style="height: 200px; width: 200px; border: 1px solid black; padding: 10px; border-radius: 10px; outline: none;"></div>
         <button style="margin-left: 10px">Send</button>
       </div>
       <div class="list"></div>
       <div class="tone-buttons" style="display: none;">
         <button>Tone 1</button>
         <button>Tone 2</button>
         <button>Tone 3</button>
         <button>Tone 4</button>
         <button>Tone 5</button>
       </div>
     </div>
   </div>
  `;
    document.body.append(div);

    // ✅ Attach JS
    const chatBox = document.getElementById("chatBox");
    const header = chatBox.querySelector(".chat-header");
    const submitButton = chatBox.querySelector(".chat-input button");
    const input = chatBox.querySelector(".chat-input #message");
    const list = chatBox.querySelector(".list");

    header.addEventListener("click", () => {
        chatBox.classList.toggle("open");
        if (chatBox.classList.contains("open")) {
            input.focus();
        }
    });

    submitButton.addEventListener("click", async () => {
        const message = input.innerText;
        if (!message) return;

        submitButton.classList.add("loading");
        let suggestion = await fixWithGemini(message);
        suggestion = suggestion.match(/```(?:json|JSON)?\s*([\s\S]*?)\s*```/)
        submitButton.classList.remove("loading");
        suggestion = JSON.parse(suggestion[1]);
        if (suggestion) {
            // input.value = suggestion;
            input.innerHTML = suggestion["correctAnswer"];
            list.innerHTML = `
                <p>${suggestion["alternativeText"]}</p>
                <p>${suggestion["whatElseItCouldBe"]}</p>
            `
        } else {
            alert("Failed to get suggestion 😢");
        }
    });

    // ✅ Gemini API call
    async function fixWithGemini(text) {
        try {
            const apiKey = API_KEY; // TODO: replace securely
            const resp = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        contents: [{
                            parts: [
                                {
                                    text: `
You are a professional English teacher.
You are teaching students how to write professional english and students will ask you questions and
you will reply them with rewriting the input they (students) gave you and return as json format like following
{
  input: string,
  correctAnswer: string,
  yourResponse: string,
  alternativeText: string,
  whatElseItCouldBe: string,
}

For example
student will give you "type a message..."
Your response will be
{
input: "type a message...",
  correctAnswer: "Please type a message...",
  yourResponse: "it could be written as 'Please type a message'",
  alternativeText: "Could you please type a messsage...",
  whatElseItCouldBe: "Please, could you type a messsage...",
}

Input: "${text}"
` }
                                // { text: `You are a spell-checker. Always return only the corrected text, nothing else. If text is nonsense, return it unchanged. Input: "${text}"` }
                            ]
                        }],
                    }),
                }
            );

            const data = await resp.json();
            return data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
        } catch (e) {
            console.error("Gemini error:", e);
            return null;
        }
    }
});
