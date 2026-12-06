import { getWishlist } from './wishlistData.js';
import { db } from './firebase.js';
import { doc, getDoc }
  from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';

export async function renderOtherWishlist(ownerUid) {
  const titleEl = document.getElementById('other-wishlist-title');
  const listEl = document.getElementById('other-wishlist-list');
  listEl.innerHTML = '';

  // Title: "Name's Wishlist" or "Email's Wishlist"
  const userSnap = await getDoc(doc(db, 'users', ownerUid));
  let label = 'Wishlist';
  if (userSnap.exists()) {
    const data = userSnap.data();
    label = (data.name && data.name.trim() !== '')
      ? `${data.name}'s Wishlist`
      : `${data.email || 'Unknown'}'s Wishlist`;
  }
  titleEl.textContent = label;

  const items = await getWishlist(ownerUid);
  if (items === null || items.length === 0) {
    const li = document.createElement('li');
    li.textContent = 'No items yet.';
    listEl.appendChild(li);
    return;
  }

  items.forEach((item) => {
    const li = document.createElement('li');

    const titleSpan = document.createElement('span');
    titleSpan.textContent = item.title;
    li.appendChild(titleSpan);

    if (item.link) {
      li.appendChild(document.createTextNode(' — '));
      const linkEl = document.createElement('a');
      linkEl.href = item.link;
      linkEl.textContent = 'View Product';
      linkEl.target = '_blank';
      linkEl.rel = 'noopener noreferrer';
      li.appendChild(linkEl);
    }

    if (item.description) {
      const descDiv = document.createElement('div');
      descDiv.textContent = item.description;
      descDiv.classList.add('gift-description');
      li.appendChild(descDiv);
    }

    // Future check-off slot: a placeholder container where the
    // purchase checkbox/status will be injected later.
    const purchaseSlot = document.createElement('div');
    purchaseSlot.classList.add('purchase-slot');
    purchaseSlot.dataset.itemIndex = items.indexOf(item);
    li.appendChild(purchaseSlot);

    listEl.appendChild(li);
  });
}