/* ============================================================
   IMPORTS
   ============================================================ */
import { db } from './firebase.js';
import { doc, getDoc, setDoc }
  from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';

/* ============================================================
   GET WISHLIST
   Returns the items array, or null if the document doesn't exist.
   The null return lets callers distinguish "empty wishlist" from
   "no wishlist yet" (which ensureWishlist uses to create one).
   ============================================================ */
export async function getWishlist(uid) {
  const snap = await getDoc(doc(db, 'wishlists', uid));
  return snap.exists() ? (snap.data().items || []) : null;
}

/* ============================================================
   ENSURE WISHLIST
   Creates an empty wishlist document if one doesn't exist.
   Always returns the current (or newly created) items array.
   ============================================================ */
export async function ensureWishlist(uid) {
  const items = await getWishlist(uid);
  if (items === null) {
    await setDoc(doc(db, 'wishlists', uid), { items: [] });
    return [];
  }
  return items;
}

/* ============================================================
   ADD GIFT
   Appends a new item to the end of the items array.
   ============================================================ */
export async function addGift(uid, title, link, description) {
  const wishlistRef = doc(db, 'wishlists', uid);
  const wishlistDoc = await getDoc(wishlistRef);
  const items = wishlistDoc.exists() ? (wishlistDoc.data().items || []) : [];
  items.push({ title, link, description });
  await setDoc(wishlistRef, { items }, { merge: true });
}

/* ============================================================
   UPDATE GIFT
   Merges the given fields into the item at the given index.
   Silently does nothing if the document or index is invalid.
   ============================================================ */
export async function updateGift(uid, index, updatedFields) {
  const wishlistRef = doc(db, 'wishlists', uid);
  const wishlistDoc = await getDoc(wishlistRef);
  if (!wishlistDoc.exists()) return;

  const items = wishlistDoc.data().items || [];
  if (index < 0 || index >= items.length) return;

  items[index] = { ...items[index], ...updatedFields };
  await setDoc(wishlistRef, { items }, { merge: true });
}

/* ============================================================
   DELETE GIFT
   Removes the item at the given index.
   Silently does nothing if the document or index is invalid.
   ============================================================ */
export async function deleteGift(uid, index) {
  const wishlistRef = doc(db, 'wishlists', uid);
  const wishlistDoc = await getDoc(wishlistRef);
  if (!wishlistDoc.exists()) return;

  const items = wishlistDoc.data().items || [];
  items.splice(index, 1);
  await setDoc(wishlistRef, { items }, { merge: true });
}