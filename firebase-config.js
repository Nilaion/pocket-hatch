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
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "000000000000",
  appId: "1:000000000000:web:000000000000"
};

// Teacher Gmail accounts that automatically unlock the Teacher Dashboard
window.TEACHER_EMAILS = [
  "teacher@gmail.com"
];

// Fallback Teacher PIN (useful in Demo Mode or quick classroom demo)
window.TEACHER_PIN = "1234";
