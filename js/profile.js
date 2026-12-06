/* ============================================================
   IMPORTS
   ============================================================ */
import { auth, db } from './firebase.js';
import { verifyBeforeUpdateEmail, updatePassword, EmailAuthProvider,
         reauthenticateWithCredential }
  from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
import { doc, getDoc, setDoc, collection, getDocs, writeBatch }
  from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';

/* ============================================================
   LOAD PROFILE DATA
   ============================================================ */
export async function loadProfileData(uid) {
  const userDoc = await getDoc(doc(db, 'users', uid));
  const data = userDoc.exists() ? userDoc.data() : {};
  return {
    name: data.name || '',
    email: auth.currentUser.email,
    partnerUid: data.partnerUid || ''
  };
}

/* ============================================================
   PARTNER SELECT (DROPDOWN)
   ============================================================ */
export async function populatePartnerSelect(currentUid, selectedUid) {
  const select = document.getElementById('profile-partner-select');
  select.innerHTML = '';

  const noneOpt = document.createElement('option');
  noneOpt.value = '';
  noneOpt.textContent = '— No partner —';
  select.appendChild(noneOpt);

  const snap = await getDocs(collection(db, 'users'));
  snap.forEach((docSnap) => {
    if (docSnap.id === currentUid) return;
    const data = docSnap.data();
    const label = (data.name && data.name.trim() !== '')
      ? data.name
      : (data.email || 'Unknown');
    const opt = document.createElement('option');
    opt.value = docSnap.id;
    opt.textContent = label;
    if (docSnap.id === selectedUid) opt.selected = true;
    select.appendChild(opt);
  });
}

/* ============================================================
   SAVE DISPLAY NAME
   ============================================================ */
export async function saveDisplayName(uid, name) {
  await setDoc(doc(db, 'users', uid), { name }, { merge: true });
}

/* ============================================================
   SAVE PARTNER (BIDIRECTIONAL)
   ============================================================ */
export async function savePartner(uid, partnerUid) {
  const batch = writeBatch(db);

  // Clear the previous partner's back-reference, if any
  const currentSnap = await getDoc(doc(db, 'users', uid));
  const oldPartner = currentSnap.exists() ? currentSnap.data().partnerUid : '';
  if (oldPartner && oldPartner !== partnerUid) {
    batch.set(doc(db, 'users', oldPartner), { partnerUid: '' }, { merge: true });
  }

  // Set this user's partner
  batch.set(doc(db, 'users', uid), { partnerUid: partnerUid || '' }, { merge: true });

  // Set the reciprocal back-reference
  if (partnerUid) {
    batch.set(doc(db, 'users', partnerUid), { partnerUid: uid }, { merge: true });
  }

  await batch.commit();
}

/* ============================================================
   EMAIL CHANGE (VERIFICATION REQUIRED)
   ============================================================ */
export async function requestEmailChange(newEmail) {
  try {
    await verifyBeforeUpdateEmail(auth.currentUser, newEmail);
    return { success: true };
  } catch (error) {
    return { success: false, code: error.code };
  }
}

/* ============================================================
   PASSWORD CHANGE (REAUTH REQUIRED)
   ============================================================ */
export async function changePassword(currentPassword, newPassword) {
  try {
    const credential = EmailAuthProvider.credential(
      auth.currentUser.email, currentPassword
    );
    await reauthenticateWithCredential(auth.currentUser, credential);
    await updatePassword(auth.currentUser, newPassword);
    return { success: true };
  } catch (error) {
    return { success: false, code: error.code };
  }
}