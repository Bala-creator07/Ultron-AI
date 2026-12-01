// Firebase Configuration for Ultron AI
// When served via Express (npm run dev), /firebase-config.js is generated dynamically from .env.
// This static fallback uses placeholders so no API keys are committed to Git.
const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "YOUR_FIREBASE_AUTH_DOMAIN",
  projectId: "YOUR_FIREBASE_PROJECT_ID",
  storageBucket: "YOUR_FIREBASE_STORAGE_BUCKET",
  messagingSenderId: "YOUR_FIREBASE_MESSAGING_SENDER_ID",
  appId: "YOUR_FIREBASE_APP_ID"
};

// Initialize Firebase App & Auth
let auth = null;
if (typeof firebase !== 'undefined' && firebaseConfig.apiKey && firebaseConfig.apiKey !== 'YOUR_FIREBASE_API_KEY') {
  try {
    firebase.initializeApp(firebaseConfig);
    auth = firebase.auth();
    console.log(`Firebase Authentication initialized for project ${firebaseConfig.projectId}.`);
  } catch (err) {
    console.warn("Firebase initialization warning:", err);
  }
}
