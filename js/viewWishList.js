/* ============================================================
   IMPORTS
   ============================================================ */
import { getWishlist } from './wishlistData.js';
import { db } from './firebase.js';
import { doc, getDoc }
  from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';

/* ============================================================
   RENDER OTHER USER'S WISHLIST
   Read-only view of another family member's wishlist. Shows the
   owner's name as the title, then each item with its link,
   description, and a placeholder slot for the future
   purchase check-off feature.
   ============================================================ */
export async function renderOtherWishlist(ownerUid) {
  const titleEl = document.getElementById('other-wishlist-title');
  const listEl = document.getElementById('other-wishlist-list');
  listEl.innerHTML = '';
  titleEl.textContent = '';   // clear stale title during load

  /* ----------------------------------------------------------
     Title: "Name's Wishlist" or "Email's Wishlist"
     ---------------------------------------------------------- */
  titleEl.textContent = await getOwnerLabel(ownerUid);

  /* ----------------------------------------------------------
     Items
     ---------------------------------------------------------- */
  const items = await getWishlist(ownerUid);
  if (items === null || items.length === 0) {
    const li = document.createElement('li');
    li.textContent = 'No items yet.';
    listEl.appendChild(li);
    return;
  }

  items.forEach((item, index) => {
    const li = document.createElement('li');
    renderItem(li, item, index);
    listEl.appendChild(li);
  });
}

/* ============================================================
   HELPER: OWNER LABEL
   Returns "Name's Wishlist" or falls back to "Email's Wishlist"
   (or just "Wishlist" if the user document is missing).
   ============================================================ */
async function getOwnerLabel(ownerUid) {
  const userSnap = await getDoc(doc(db, 'users', ownerUid));
  if (!userSnap.exists()) return 'Wishlist';
  const data = userSnap.data();
  return (data.name && data.name.trim() !== '')
    ? `${data.name}'s Wishlist`
    : `${data.email || 'Unknown'}'s Wishlist`;
}

/* ============================================================
   HELPER: RENDER ONE ITEM
   Fills the given <li> with the title, optional link, optional
   description, and the future purchase-slot placeholder.
   ============================================================ */
function renderItem(li, item, index) {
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
  purchaseSlot.dataset.itemIndex = index;
  li.appendChild(purchaseSlot);
}