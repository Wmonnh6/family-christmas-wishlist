/* ============================================================
   IMPORTS
   ============================================================ */
import { auth, db } from './firebase.js';
import { setupAuth } from './auth.js';
import { renderWishlist } from './wishlistUI.js';
import { addGift } from './wishlistData.js';
import { requestPasswordReset } from './passwordReset.js';
import { renderUserMenu } from './userList.js';
import { renderOtherWishlist } from './viewWishList.js';
import { applySavedTheme, saveTheme } from './settingsUI.js';
import { renderProfile, setupProfileHandlers } from './profileUI.js';
import { renderDrawPage, setupDrawHandlers } from './drawUI.js';
import { getDrawYear } from './draw.js';
import { signOut } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
import { doc, getDoc, setDoc }
  from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';

/* ============================================================
   LOGIN
   ============================================================ */
async function handleLogin(user) {
  const userDoc = await getDoc(doc(db, 'users', user.uid));
  let displayName;

  if (userDoc.exists()) {
    const data = userDoc.data();
    displayName = data.name || user.email;
    // Backfill email if missing (needed for the user menu fallback)
    if (!data.email) {
      await setDoc(doc(db, 'users', user.uid), { email: user.email }, { merge: true });
    }
  } else {
    await setDoc(doc(db, 'users', user.uid), {
      name: '',
      email: user.email,
      partnerUid: '',
      drawnBy: ''
    });
    displayName = user.email;
  }

  document.getElementById('profile-link').textContent = displayName;

  await renderWishlist(user.uid);
  await renderUserMenu(user.uid, onSelectUser, onSelectDraw);
  await applySavedTheme(user.uid);
  await updateShoppingBanner(user.uid);
}

/* ============================================================
   VIEW NAVIGATION
   ============================================================ */
let navToken = 0;

async function onSelectUser(uid, isSelf) {
  const token = ++navToken;

  // Close both dropdowns
  document.getElementById('user-dropdown').classList.add('hidden');
  document.getElementById('profile-dropdown').classList.add('hidden');

  const myView = document.getElementById('my-wishlist-view');
  const otherView = document.getElementById('other-wishlist-view');
  const profileView = document.getElementById('profile-view');

  profileView.classList.add('hidden');
  document.getElementById('settings-view').classList.add('hidden');
  document.getElementById('draw-view').classList.add('hidden');

  if (isSelf) {
    otherView.classList.add('hidden');
    myView.classList.remove('hidden');
    const user = auth.currentUser;
    if (user) await renderWishlist(user.uid);
  } else {
    myView.classList.add('hidden');
    otherView.classList.remove('hidden');
    await renderOtherWishlist(uid);
  }
  // If a newer navigation started while we were loading,
  // don't let this stale render finish affecting the UI.
  if (token !== navToken) return;
}

async function onSelectDraw() {
  document.getElementById('user-dropdown').classList.add('hidden');
  document.getElementById('profile-dropdown').classList.add('hidden');

  document.getElementById('my-wishlist-view').classList.add('hidden');
  document.getElementById('other-wishlist-view').classList.add('hidden');
  document.getElementById('profile-view').classList.add('hidden');
  document.getElementById('settings-view').classList.add('hidden');
  
  const user = auth.currentUser;
  if (!user) return;

  // Load data first, then reveal the view
  await renderDrawPage(user.uid);
  document.getElementById('draw-view').classList.remove('hidden');
}

/* ============================================================
   SHOPPING-FOR BANNER
   ============================================================ */
async function updateShoppingBanner(uid) {
  const year = await getDrawYear();
  const snap = await getDoc(doc(db, 'users', uid));
  const me = snap.exists() ? snap.data() : {};
  const banner = document.getElementById('shopping-for-banner');
  const nameEl = document.getElementById('shopping-for-name');
  const viewBtn = document.getElementById('shopping-for-view-btn');

  if (me.drawnUid && me.drawYear === year) {
    const chosenSnap = await getDoc(doc(db, 'users', me.drawnUid));
    const chosen = chosenSnap.exists() ? chosenSnap.data() : {};
    const label = (chosen.name && chosen.name.trim() !== '') ? chosen.name : (chosen.email || 'Unknown');
    nameEl.textContent = label;
    banner.classList.remove('hidden');
    viewBtn.dataset.uid = me.drawnUid;
  } else {
    banner.classList.add('hidden');
    viewBtn.dataset.uid = '';
  }
}

/* ============================================================
   HEADER MENUS (HAMBURGER + PROFILE)
   ============================================================ */
document.getElementById('profile-link').addEventListener('click', (e) => {
  e.preventDefault();
  document.getElementById('profile-dropdown').classList.toggle('hidden');
});

document.getElementById('user-menu-btn').addEventListener('click', (e) => {
  e.preventDefault();
  document.getElementById('user-dropdown').classList.toggle('hidden');
});

// Close both dropdowns on outside click
document.addEventListener('click', (e) => {
  const profileMenu = document.getElementById('profile-menu');
  const userMenu = document.getElementById('user-menu');
  if (profileMenu && !profileMenu.contains(e.target)) {
    document.getElementById('profile-dropdown').classList.add('hidden');
  }
  if (userMenu && !userMenu.contains(e.target)) {
    document.getElementById('user-dropdown').classList.add('hidden');
  }
});

/* ============================================================
   PROFILE DROPDOWN ACTIONS
   ============================================================ */
document.getElementById('menu-logout').addEventListener('click', async (e) => {
  e.preventDefault();
  await signOut(auth);
});

document.getElementById('menu-profile').addEventListener('click', async (e) => {
  e.preventDefault();
  document.getElementById('profile-dropdown').classList.add('hidden');
  document.getElementById('my-wishlist-view').classList.add('hidden');
  document.getElementById('other-wishlist-view').classList.add('hidden');
  document.getElementById('settings-view').classList.add('hidden');
  document.getElementById('draw-view').classList.add('hidden');
  
  const user = auth.currentUser;
  if (!user) return;

  // Load data first, then reveal the view
  await renderProfile(user.uid);
  document.getElementById('profile-view').classList.remove('hidden');
});

document.getElementById('menu-settings').addEventListener('click', async (e) => {
  e.preventDefault();
  document.getElementById('profile-dropdown').classList.add('hidden');
  document.getElementById('my-wishlist-view').classList.add('hidden');
  document.getElementById('other-wishlist-view').classList.add('hidden');
  document.getElementById('profile-view').classList.add('hidden');
  document.getElementById('draw-view').classList.add('hidden');

  const user = auth.currentUser;
  if (user) {
    const snap = await getDoc(doc(db, 'users', user.uid));
    const theme = snap.exists() ? (snap.data().theme || 'light') : 'light';
    document.getElementById('theme-select').value = theme;
  }
  // Show view after the select has been populated
  document.getElementById('settings-view').classList.remove('hidden');
});

/* ============================================================
   ADD GIFT FORM
   ============================================================ */
const addGiftForm = document.getElementById('add-gift-form');

document.getElementById('add-gift-btn').addEventListener('click', () => {
  addGiftForm.classList.toggle('hidden');
});

document.getElementById('cancel-gift-btn').addEventListener('click', () => {
  addGiftForm.classList.add('hidden');
  document.getElementById('gift-title').value = '';
  document.getElementById('gift-link').value = '';
  document.getElementById('gift-description').value = '';
});

document.getElementById('save-gift-btn').addEventListener('click', async () => {
  const user = auth.currentUser;
  if (!user) return;

  const title = document.getElementById('gift-title').value.trim();
  const link = document.getElementById('gift-link').value.trim();
  const description = document.getElementById('gift-description').value.trim();
  if (!title) return;

  await addGift(user.uid, title, link, description);

  document.getElementById('gift-title').value = '';
  document.getElementById('gift-link').value = '';
  document.getElementById('gift-description').value = '';
  addGiftForm.classList.add('hidden');

  await renderWishlist(user.uid);
});

/* ============================================================
   SHOPPING-FOR BANNER BUTTON
   ============================================================ */
document.getElementById('shopping-for-view-btn').addEventListener('click', async (e) => {
  const uid = e.target.dataset.uid;
  if (uid) await onSelectUser(uid, false);
});

/* ============================================================
   THEME
   ============================================================ */
document.getElementById('theme-select').addEventListener('change', async (e) => {
  await saveTheme(e.target.value);
});

/* ============================================================
   FORGOT PASSWORD
   ============================================================ */
const resetForm = document.getElementById('reset-form');
const resetMessage = document.getElementById('reset-message');

document.getElementById('forgot-password-btn').addEventListener('click', () => {
  resetForm.classList.remove('hidden');
  resetMessage.textContent = '';
});

document.getElementById('cancel-reset-btn').addEventListener('click', () => {
  resetForm.classList.add('hidden');
  document.getElementById('reset-email').value = '';
  resetMessage.textContent = '';
});

document.getElementById('send-reset-btn').addEventListener('click', async () => {
  const email = document.getElementById('reset-email').value.trim();
  if (!email) return;

  const result = await requestPasswordReset(email);
  if (result.success) {
    resetMessage.textContent = 'If that email is registered, a reset link has been sent.';
    resetMessage.style.color = 'green';
  } else {
    resetMessage.textContent = 'Something went wrong. Please try again.';
    resetMessage.style.color = 'red';
  }
});

/* ============================================================
   MODULE SETUP (runs once at load)
   ============================================================ */
setupAuth(handleLogin, null);

setupProfileHandlers((newDisplayName) => {
  document.getElementById('profile-link').textContent = newDisplayName;
});

setupDrawHandlers(async (arg) => {
  const user = auth.currentUser;
  if (!user) return;

  if (typeof arg === 'string') {
    // "View Their Wishlist" was clicked
    await onSelectUser(arg, false);
  } else {
    // Draw or reset completed — refresh the banner
    await updateShoppingBanner(user.uid);
  }
});