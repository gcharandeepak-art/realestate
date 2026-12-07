# Balaji Properties & Lands - Real Estate App Setup Guide

## 🚀 App is running at: http://localhost:5173/

---

## 🔥 Firebase Setup (Required for real data)

### Step 1: Create Firebase Project
1. Go to https://console.firebase.google.com/
2. Click "Add Project" → Enter name "BalajiProperties" → Create
3. Click "Web App" icon (</>) to register your web app

### Step 2: Enable Google Authentication
1. Firebase Console → Authentication → Sign-in method
2. Enable **Google** provider
3. Add your domain to authorized domains

### Step 3: Create Firestore Database  
1. Firebase Console → Firestore Database → Create database
2. Choose **Production mode** or **Test mode** (use test for development)
3. Select your region

### Step 4: Enable Storage (for photos)
1. Firebase Console → Storage → Get started
2. Use default settings

### Step 5: Update Config File
Open `src/firebase/config.js` and replace with your credentials:

```js
const firebaseConfig = {
  apiKey: "your-actual-api-key",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
};
```

### Step 6: Firestore Security Rules
In Firebase Console → Firestore → Rules, paste:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /listings/{listingId} {
      allow read: if true;
      allow create: if request.auth != null;
      allow update, delete: if request.auth != null && 
        request.auth.uid == resource.data.sellerUid;
    }
  }
}
```

### Step 7: Storage Rules
In Firebase Console → Storage → Rules:

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /listings/{userId}/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

---

## 📱 App Features

| Feature | Description |
|---------|------------|
| 🎬 3D Landing Page | Three.js animated houses and floating elements |
| 🔐 Google Login | Sign in with Gmail - Seller or Buyer role |
| 🏠 Seller Dashboard | Add land listings with photos, price, details |
| 🔍 Buyer Browse | Search, filter, sort all available lands |
| 📞 Contact Seller | Email or WhatsApp directly from listing |
| 🗑️ Manage Listings | Sellers can view and delete their listings |

## 🛠️ Run Commands

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```
