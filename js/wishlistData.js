import { db } from './firebase.js';
import { doc, getDoc, setDoc }
  from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';

export async function getWishlist(uid) {
  const snap = await getDoc(doc(db, 'wishlists', uid));
  return snap.exists() ? (snap.data().items || []) : null;
}

export async function ensureWishlist(uid) {
  const items = await getWishlist(uid);
  if (items === null) {
    await setDoc(doc(db, 'wishlists', uid), { items: [] });
    return [];
  }
  return items;
}

// Add Gifts
export async function addGift(uid, title, link, description) {
  const wishlistRef = doc(db, 'wishlists', uid);
  const wishlistDoc = await getDoc(wishlistRef);
  const items = wishlistDoc.exists() ? (wishlistDoc.data().items || []) : [];
  items.push({ title, link, description });
  await setDoc(wishlistRef, { items }, { merge: true });
}

// Update Gifts
export async function updateGift(uid, index, updatedFields) {
  const wishlistRef = doc(db, 'wishlists', uid);
  const wishlistDoc = await getDoc(wishlistRef);
  if (!wishlistDoc.exists()) return;

  const items = wishlistDoc.data().items || [];
  if (index < 0 || index >= items.length) return;

  items[index] = { ...items[index], ...updatedFields };
  await setDoc(wishlistRef, { items }, { merge: true });
}

// Delete Gifts
export async function deleteGift(uid, index) {
  const wishlistRef = doc(db, 'wishlists', uid);
  const wishlistDoc = await getDoc(wishlistRef);
  if (!wishlistDoc.exists()) return;

  const items = wishlistDoc.data().items || [];
  items.splice(index, 1);
  await setDoc(wishlistRef, { items }, { merge: true });
}