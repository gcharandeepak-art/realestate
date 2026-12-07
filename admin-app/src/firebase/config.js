// Firebase configuration for the ADMIN app.
// IMPORTANT: use EXACTLY the same values as the customer website
// (realestate-app/src/firebase/config.js). Both apps must talk to the same Firebase project,
// otherwise the admin app cannot see the customers' requests.
// Get the values from https://console.firebase.google.com -> Project Settings -> Your apps -> Web app.

import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

// false until real keys are pasted above
export const isFirebaseConfigured =
  firebaseConfig.apiKey !== 'YOUR_API_KEY' && firebaseConfig.projectId !== 'YOUR_PROJECT_ID';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export default app;
