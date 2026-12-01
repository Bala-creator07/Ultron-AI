require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { OpenAI } = require('openai');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize OpenAI client with Groq endpoint
const groqApiKey = process.env.GROQ_API_KEY;
const client = groqApiKey
  ? new OpenAI({
      baseURL: "https://api.groq.com/openai/v1",
      apiKey: groqApiKey
    })
  : null;

app.use(cors());
app.use(express.json());

// Serve Firebase config dynamically from .env so no keys are committed to Git
app.get('/firebase-config.js', (req, res) => {
  const firebaseConfig = {
    apiKey: process.env.FIREBASE_API_KEY || "YOUR_FIREBASE_API_KEY",
    authDomain: process.env.FIREBASE_AUTH_DOMAIN || "",
    projectId: process.env.FIREBASE_PROJECT_ID || "",
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || "",
    messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || "",
    appId: process.env.FIREBASE_APP_ID || ""
  };

  res.type('application/javascript');
  res.send(
    `const firebaseConfig = ${JSON.stringify(firebaseConfig)};\n` +
    `let auth = null;\n` +
    `if (typeof firebase !== 'undefined' && firebaseConfig.apiKey && firebaseConfig.apiKey !== 'YOUR_FIREBASE_API_KEY') {\n` +
    `  try {\n` +
    `    firebase.initializeApp(firebaseConfig);\n` +
    `    auth = firebase.auth();\n` +
    `  } catch (err) {\n` +
    `    console.warn("Firebase initialization warning:", err);\n` +
    `  }\n` +
    `}\n`
  );
});

// Serve static frontend files
app.use(express.static(path.join(__dirname)));

// Chat API Route
app.post('/api/chat', async (req, res) => {
  try {
    if (!client) {
      return res.status(500).json({ error: "GROQ_API_KEY is not configured in .env" });
    }

    const { message, history } = req.body;

    const messages = [
      { role: "system", content: "You are Ultron AI, an intelligent assistant with a luminous aurora gradient and glassmorphism interface." }
    ];

    if (history && history.length > 0) {
      messages.push(...history);
    }
    messages.push({ role: "user", content: message });

    const models = ["qwen/qwen3.8-27b", "openai/gpt-oss-20b", "openai/gpt-oss-120b"];
    let completion = null;
    let lastError = null;

    for (const model of models) {
      try {
        completion = await client.chat.completions.create({
          model,
          messages,
          temperature: 0.7,
          max_tokens: 2048,
          stream: false
        });
        if (completion?.choices?.[0]?.message?.content) break;
      } catch (err) {
        lastError = err;
        console.warn(`Groq model ${model} failed:`, err.message);
      }
    }

    if (!completion?.choices?.[0]?.message?.content) {
      throw lastError || new Error("No response returned from Groq.");
    }

    res.json({ response: completion.choices[0].message.content });
  } catch (error) {
    console.error("AI API Error:", error);
    res.status(500).json({ error: `Backend Error: ${error.message}` });
  }
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
