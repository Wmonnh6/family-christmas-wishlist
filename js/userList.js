/* ============================================================
   IMPORTS
   ============================================================ */
import { db } from './firebase.js';
import { collection, getDocs }
  from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';

/* ============================================================
   RENDER USER MENU (HAMBURGER DROPDOWN)
   Builds the left-side hamburger menu:
     1. "My Wishlist"
     2. "Draw Person"
     3. Every other user as "Name's Wishlist" (or email fallback)
   ============================================================ */
export async function renderUserMenu(currentUid, onSelectUser, onSelectDraw) {
  const menu = document.getElementById('user-dropdown');
  menu.innerHTML = '';

  /* ----------------------------------------------------------
     Static entries
     ---------------------------------------------------------- */
  appendStaticEntry(menu, 'My Wishlist', () => onSelectUser(currentUid, true));
  appendStaticEntry(menu, 'Draw Person', () => onSelectDraw());

  /* ----------------------------------------------------------
     Other users
     ---------------------------------------------------------- */
  const snap = await getDocs(collection(db, 'users'));
  snap.forEach((docSnap) => {
    if (docSnap.id === currentUid) return;
    const data = docSnap.data();
    const label = (data.name && data.name.trim() !== '')
      ? `${data.name}'s Wishlist`
      : `${data.email || 'Unknown'}'s Wishlist`;

    appendStaticEntry(menu, label, () => onSelectUser(docSnap.id, false));
  });
}

/* ============================================================
   HELPER: APPEND MENU ENTRY
   Creates an <a> element, prevents default navigation, and
   wires it to the given click callback.
   ============================================================ */
function appendStaticEntry(menu, text, onClick) {
  const link = document.createElement('a');
  link.href = '#';
  link.textContent = text;
  link.addEventListener('click', (e) => {
    e.preventDefault();
    onClick();
  });
  menu.appendChild(link);
}