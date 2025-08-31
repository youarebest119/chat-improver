let API_KEY = "";

window.addEventListener("load", () => {
    const div = document.createElement("div");
    chrome.storage.local.get("savedValue", (data) => {
        if (data.savedValue) {
            API_KEY = data.savedValue;
        }
    });
    div.innerHTML = `
         <style>
        @import url('https://fonts.googleapis.com/css2?family=Instrument+Sans:ital,wght@0,400..700;1,400..700&display=swap');

        .custom_chat_improver * {
            font-family: "Instrument Sans", sans-serif;
            box-sizing: border-box;
            padding: 0;
            margin: 0;
        }

        .custom_chat_improver *:not(.chat_box_toggle) {
            opacity: 0;
            transition: opacity 0.4s ease;
        }

        .custom_chat_improver {
            position: fixed;
            right: 20px;
            z-index: 9999999;
            bottom: 20px;
            border: 2px solid #eee;
            background-color: white;
            width: 40px;
            height: 40px;
            transition: all 0.6s cubic-bezier(0.77, 0, 0.175, 1);
            overflow: hidden;
            border-radius: 50px;
        }

        .custom_chat_improver::-webkit-scrollbar {
            width: 6px;
            height: 6px;
        }

        .custom_chat_improver .chat_box_toggle {
            position: absolute;
            top: -2px;
            opacity: 1;
            right: -2px;
            z-index: 100;
            width: 40px;
            height: 40px;
            display: flex;
            align-items: center;
            justify-content: center;
            border: none;
            outline: none;
            background-color: transparent;
            border-radius: 50px;
            cursor: pointer;
            margin-left: auto;
            display: block;
        }

        .custom_chat_improver #chatBox {
            display: flex;
            align-items: flex-end;
            padding: 10px;
        }

        .custom_chat_improver #chatBox textarea {
            width: 100%;
            height: 100px;
            border: 1px solid #eee;
            outline: none;
            border-radius: 10px;
            font-size: 13px;
            resize: none;
            padding: 10px;
        }

        .custom_chat_improver #chatBox button {
            border: none;
            outline: none;
            background-color: #4caf50;
            position: relative;
            color: white;
            padding: 10px 15px;
            border-radius: 10px;
            margin-left: 10px;
            cursor: pointer;
        }

        .custom_chat_improver .suggestions {
            padding: 10px;
            display: flex;
            flex-direction: column;
            gap: 10px;
        }

        .custom_chat_improver .suggestions p {
            color: #333;
            background-color: #efffff;
            border: 1px solid #f5f5f5;
            padding: 10px;
            border-radius: 10px;
            font-size: 13px;
            cursor: pointer;
        }

        /* Active (expanded) state */
        .custom_chat_improver.active {
            width: 300px;
            height: 200px;
            border-radius: 20px;
            overflow: clip auto;
        }

        .custom_chat_improver.active *:not(.chat_box_toggle) {
            opacity: 1;
        }

        
        /* Loading state */
        .custom_chat_improver #chatBox button.loading {
        color: transparent;   /* hide text */
        pointer-events: none; /* prevent double click */
        opacity: 0.8;
        }

        .custom_chat_improver #chatBox button.loading::after {
            content: "";
            position: absolute;
            top: 50%;
            left: 50%;
            width: 16px;
            height: 16px;
            margin: -8px 0 0 -8px;
            border: 2px solid white;
            border-top: 2px solid transparent;
            border-radius: 50%;
            animation: spin 0.8s linear infinite;
        }

            /* Spin animation */
        @keyframes spin {
            0%   { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
.custom_chat_improver .error {
color: red;
font-size: 12px;
margin-bottom: 5px;
padding: 10px;
}
.custom_chat_improver .error:empty {
display: none;
}
    </style>

   <div class="custom_chat_improver">
   <div class="error"></div>
        <button id="toggler" class="chat_box_toggle">
            💭
        </button>
        <div id="chatBox">
            <textarea name="message" id="message" placeholder="Enter you message"></textarea>
            <button type="button">Fix</button>
        </div>
        <div class="suggestions"></div>
    </div>
  `;
    document.body.append(div);


    // ✅ Attach JS
    const chatBox = document.getElementById("chatBox");
    const submitButton = chatBox.querySelector("#chatBox button");
    const input = chatBox.querySelector("#chatBox #message");
    const list = document.querySelector(".custom_chat_improver .suggestions");
    const errorMsg = document.querySelector(".custom_chat_improver .error");

    // ui animation
    document.querySelector(".custom_chat_improver #toggler").addEventListener("click", () => {
        const box = document.querySelector(".custom_chat_improver");
        const toggleBtn = document.querySelector(".custom_chat_improver #toggler");

        if (box.classList.contains("active")) {
            box.classList.remove("active");
            toggleBtn.textContent = "💭"; // collapsed state
            list.innerHTML = "";
            input.value = "";
            errorMsg.textContent = "";
        } else {
            box.classList.add("active");
            toggleBtn.textContent = "❌"; // expanded state
            input.focus();
        }
    });

    submitButton.addEventListener("click", async () => {
        const message = input.value.trim();
        if (!message) return;

        submitButton.classList.add("loading");


        try {
            let suggestion = await fixWithGemini(message);

            // Try to extract JSON inside triple backticks
            let match = suggestion.match(/```(?:json|JSON)?\s*([\s\S]*?)\s*```/);

            let parsed = null;
            if (match) {
                try {
                    parsed = JSON.parse(match[1]);
                } catch (e) {
                    errorMsg.textContent = "Failed to parse AI response, please try again.";
                    console.error("❌ JSON parse failed:", e, match[1]);
                }
            }

            // If parsing fails, fallback: try direct parse of entire response
            if (!parsed) {
                try {
                    parsed = JSON.parse(suggestion);
                } catch (e) {
                    errorMsg.textContent = "Failed to parse AI response, please try again.";
                    console.warn("Fallback also failed, raw text used:", suggestion);
                }
            }

            submitButton.classList.remove("loading");

            if (parsed) {
                input.value = parsed["correctAnswer"] ?? "";
                list.innerHTML = `
            <p>${parsed["alternativeText"] ?? ""}</p>
            <p>${parsed["whatElseItCouldBe"] ?? ""}</p>
        `;
            } else {
                errorMsg.textContent = "Failed to parse suggestion 😢";
            }
        } catch (err) {
            errorMsg.textContent = "Something went wrong 😢";
            console.error("Gemini request error:", err);
            submitButton.classList.remove("loading");
        }

    });

    // ✅ Gemini API call
    async function fixWithGemini(text) {
        const apiKey = API_KEY;
        try {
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

and make sure the alternativeText and whatElseItCouldBe are different from correctAnswer and do not have suggestions text like "it could be written as ..."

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
            if (!resp.ok) {
                errorMsg.textContent = "API request failed, please check your API key and network.";
                throw new Error(`API error: ${resp.status} ${resp.statusText}`);
            }
            const data = await resp.json();
            return data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
        } catch (e) {
            console.error("Gemini error:", e);
            errorMsg.textContent = "API request failed, please check your API key and network.";
            return null;
        }
    }
});
