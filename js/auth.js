/* ============================================================
   IMPORTS
   ============================================================ */
import { auth } from './firebase.js';
import { signInWithEmailAndPassword, onAuthStateChanged }
  from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';

/* ============================================================
   SETUP
   ============================================================ */
export function setupAuth(onUserLoggedIn, onUserLoggedOut) {
  setupLoginHandler();
  setupAuthStateListener(onUserLoggedIn, onUserLoggedOut);
}

/* ============================================================
   LOGIN
   ============================================================ */
function setupLoginHandler() {
  document.getElementById('login-btn').addEventListener('click', async () => {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (e) {
      document.getElementById('login-error').textContent = e.message;
    }
  });
}

/* ============================================================
   AUTH STATE (LOGIN / LOGOUT)
   ============================================================ */
function setupAuthStateListener(onUserLoggedIn, onUserLoggedOut) {
  onAuthStateChanged(auth, async (user) => {
    const header = document.getElementById('app-header');
    const loginSection = document.getElementById('login-section');
    const mainSection = document.getElementById('main-section');
    const dropdown = document.getElementById('profile-dropdown');

    if (user) {
      header.style.display = 'flex';
      loginSection.style.display = 'none';
      mainSection.style.display = 'block';
      await onUserLoggedIn(user);
    } else {
      header.style.display = 'none';
      loginSection.style.display = 'block';
      mainSection.style.display = 'none';
      dropdown.classList.add('hidden'); // make sure menu is closed on logout
      if (onUserLoggedOut) onUserLoggedOut();
    }
  });
}