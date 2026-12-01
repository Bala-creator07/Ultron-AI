# Ultron AI

An AI chat web application powered by **Node.js**, **Express**, and the **Groq OpenAI-compatible API**, featuring an aurora gradient & glassmorphism interface, animated splash loader, Firebase Authentication (with local fallback), and shareable/exportable chat sessions.

## Features

- **Aurora Gradient & Glassmorphism UI**: Translucent frosted panels over animated ambient gradient orbs, plus an initial splash screen with an animated logo ring and progress bar.
- **Groq LLM Backend (`/api/chat`)**: Routes prompts securely through Express using `GROQ_API_KEY` from `.env`, with automatic model fallback across:
  - `qwen/qwen3.8-27b`
  - `openai/gpt-oss-20b`
  - `openai/gpt-oss-120b`
- **User Authentication**: Sign In / Sign Up via Firebase Auth (`firebase-config.js`) with per-user `localStorage` chat history isolation and a local fallback mode.
- **Conversation Tools**: Create, switch, and delete chats, share conversations via URL query parameters (`?share=...`), export transcripts to `.txt`, and clear active threads.
- **Responsive Design**: Desktop sidebar and slide-over mobile navigation drawer.

## Tech Stack

- **Backend**: Node.js, Express 5, `openai` SDK (configured for Groq endpoint), `dotenv`, `cors`
- **Frontend**: HTML5, CSS3 (Glassmorphism + CSS Animations), Vanilla JavaScript
- **Auth**: Firebase Web SDK (Compat v10.8.0)

## Project Structure

```text
ULTRON AI/
├── index.html          # Main UI, splash loader, auth modal, and chat layout
├── style.css           # Aurora gradient & glassmorphism styling
├── script.js           # Client chat logic, loader, history, sharing, and auth UI
├── server.js           # Express server and /api/chat Groq proxy endpoint
├── firebase-config.js  # Firebase app & auth initialization
├── .env.example        # Environment variable template
├── package.json        # Dependencies and npm scripts
└── README.md
```

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/Bala-creator07/Ultron-AI.git
cd Ultron-AI
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env` and add your Groq API key from [console.groq.com](https://console.groq.com):

```bash
cp .env.example .env
```

`.env`:

```env
PORT=3000
GROQ_API_KEY=your_groq_api_key_here

# Optional: Firebase Web Authentication Config
FIREBASE_API_KEY=your_firebase_api_key_here
FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
FIREBASE_APP_ID=your_firebase_app_id
```

> **Note:** Never commit your `.env` file. It is excluded via `.gitignore`, and `server.js` injects both the Groq key and Firebase web config dynamically from `.env`. Without Firebase variables, authentication automatically falls back to local browser storage.

### 4. Run the application

```bash
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000) in your browser.

## Scripts

- `npm start` — Starts `node server.js`
- `npm run dev` — Starts `node server.js` for local development
