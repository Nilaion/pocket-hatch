// ============================================================
// POCKET HATCH: ELEMENTAL FRIENDS — FIREBASE CONFIGURATION
// ============================================================
// Leave apiKey as "YOUR_API_KEY" to run immediately in Local Demo Mode.
// To enable Online Class Mode (50+ students, Gmail login, Realtime Boss & PvP):
// 1. Go to https://console.firebase.google.com/ -> Create Project
// 2. Enable Authentication -> Sign-in method -> Google
// 3. Enable Cloud Firestore Database (Test mode or Rules)
// 4. Paste your Firebase Web App config below and save!

window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyBY9Ob1OSB1_867iB1nALxTOrWI3fetBxs",
  authDomain: "nilaion.firebaseapp.com",
  projectId: "nilaion",
  storageBucket: "nilaion.firebasestorage.app",
  messagingSenderId: "908822598959",
  appId: "1:908822598959:web:d389d80e5f945e2365fdda",
  measurementId: "G-CJ7LKFW27L"
};

// Teacher Gmail accounts that automatically unlock the Teacher Dashboard
window.TEACHER_EMAILS = [
  "quocnam.aspk34@gmail.com"
];

// Fallback Teacher PIN (useful in Demo Mode or quick classroom demo)
window.TEACHER_PIN = "210722";
