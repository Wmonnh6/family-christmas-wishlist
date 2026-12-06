import { db } from './firebase.js';
import { collection, getDocs }
  from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';

export async function renderUserMenu(currentUid, onSelectUser) {
  const menu = document.getElementById('user-dropdown');
  menu.innerHTML = '';

  // "My Wishlist" always first
  const myLink = document.createElement('a');
  myLink.href = '#';
  myLink.textContent = 'My Wishlist';
  myLink.addEventListener('click', (e) => {
    e.preventDefault();
    onSelectUser(currentUid, true);
  });
  menu.appendChild(myLink);

  // All other users
  const snap = await getDocs(collection(db, 'users'));
  snap.forEach((docSnap) => {
    if (docSnap.id === currentUid) return;
    const data = docSnap.data();
    const label = (data.name && data.name.trim() !== '')
      ? `${data.name}'s Wishlist`
      : `${data.email || 'Unknown'}'s Wishlist`;

    const link = document.createElement('a');
    link.href = '#';
    link.textContent = label;
    link.addEventListener('click', (e) => {
      e.preventDefault();
      onSelectUser(docSnap.id, false);
    });
    menu.appendChild(link);
  });
}