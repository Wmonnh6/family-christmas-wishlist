/* ============================================================
   IMPORTS
   ============================================================ */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';

/* ============================================================
   CONFIG
   (project-specific; not secret — security is enforced by
    Firestore rules, not by hiding these values)
   ============================================================ */
const firebaseConfig = {
  apiKey: "AIzaSyC_KB_OVfFzXtkGMNit8l-u_dbNgLgm500",
  authDomain: "family-christmas-477b2.firebaseapp.com",
  projectId: "family-christmas-477b2",
  storageBucket: "family-christmas-477b2.firebasestorage.app",
  messagingSenderId: "490439157726",
  appId: "1:490439157726:web:7dedf4ee80435dbd1fdf4f",
  measurementId: "G-1KYC8JW8H0"
};

/* ============================================================
   INITIALIZATION
   ============================================================ */
const app = initializeApp(firebaseConfig);

/* ============================================================
   EXPORTS
   ============================================================ */
export const auth = getAuth(app);
export const db = getFirestore(app);