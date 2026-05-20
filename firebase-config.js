// firebase-config.js
// Firebase web app credentials
const firebaseConfig = {
  apiKey: "AIzaSyAb8MDj6UAXBg0z8URBvITUzfX2E_w3C8s",
  authDomain: "christ-web.firebaseapp.com",
  projectId: "christ-web",
  storageBucket: "christ-web.firebasestorage.app",
  messagingSenderId: "671073647022",
  appId: "1:671073647022:web:c00645cc572bd41faaf03f",
  measurementId: "G-EBHL6GS96L"
};

// Check if credentials are still placeholder values
const isConfigPlaceholder = 
  !firebaseConfig.apiKey || 
  firebaseConfig.apiKey.includes("YOUR_") ||
  firebaseConfig.projectId.includes("YOUR_");

if (isConfigPlaceholder) {
  console.warn(
    "⚠️ Firebase configuration placeholder values detected!\n" +
    "Please go to firebase-config.js and insert your real Firebase Web App configuration from the Firebase Console.\n" +
    "Authentication and Firestore functionality will not work until this is completed."
  );
}

// Initialize Firebase (if SDKs are loaded)
if (typeof firebase !== 'undefined') {
  firebase.initializeApp(firebaseConfig);
  
  // Export references to window so they are globally accessible to other scripts
  window.auth = firebase.auth();
  try {
    window.db = firebase.firestore();
  } catch (e) {
    console.error("Failed to initialize Firestore database: ", e);
  }
  
  console.log("🔥 Firebase initialized successfully.");
} else {
  console.error("Firebase SDK script tags not found. Make sure the Firebase compat scripts are loaded before firebase-config.js.");
}
