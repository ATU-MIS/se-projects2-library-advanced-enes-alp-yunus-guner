import { initializeApp, getApp, getApps, FirebaseApp } from 'firebase/app';
// @ts-ignore
import { getAuth, Auth, initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getStorage, FirebaseStorage } from 'firebase/storage';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';

// Replace the values below with your specific Firebase project configuration
const firebaseConfig = {
    apiKey: "AIzaSyAaRY1duwp1VpI7NkRQSKH2pvlIeyu4rdw",
    authDomain: "skillswap-a1e10.firebaseapp.com",
    projectId: "skillswap-a1e10",
    storageBucket: "skillswap-a1e10.firebasestorage.app",
    messagingSenderId: "834468846496",
    appId: "1:834468846496:web:6ae7c0e415d12e8d13a2c5",
};

let app: FirebaseApp;
let auth: Auth;
let db: Firestore;
let storage: FirebaseStorage;

// Singleton initialization to prevent multiple instances
if (!getApps().length) {
    app = initializeApp(firebaseConfig);
    // Initialize Auth with persistence for React Native
    auth = initializeAuth(app, {
        persistence: getReactNativePersistence(ReactNativeAsyncStorage)
    });
} else {
    app = getApp();
    auth = getAuth(app);
}

db = getFirestore(app);
storage = getStorage(app);

export { app, auth, db, storage };
