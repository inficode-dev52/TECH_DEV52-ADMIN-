import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, setPersistence, browserLocalPersistence } from "firebase/auth";
import { getDatabase } from "firebase/database";
import { getStorage } from "firebase/storage";

export const firebaseConfig = {
  apiKey: "AIzaSyApQzzjzDnRmH4wzi0GtKBgfEwINwDsKBc",
  authDomain: "techdev52.firebaseapp.com",
  databaseURL: "https://techdev52-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "techdev52",
  storageBucket: "techdev52.firebasestorage.app",
  messagingSenderId: "39963019239",
  appId: "1:39963019239:web:faf6ce51b0635db08f9f42",
};
export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);
export const storage = getStorage(app);
export const persistenceReady = setPersistence(auth, browserLocalPersistence).catch(() => {});
/** Separate app instance so creating a staff account does not sign the Super Admin out. */
export const secondaryApp = () => { try { return getApp("secondary"); } catch { return initializeApp(firebaseConfig, "secondary"); } };
