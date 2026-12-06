import { auth, db } from './firebase.js';
import { doc, getDoc, setDoc }
  from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';

export async function applySavedTheme(uid) {
  const snap = await getDoc(doc(db, 'users', uid));
  const theme = snap.exists() ? (snap.data().theme || 'light') : 'light';
  document.body.classList.toggle('dark', theme === 'dark');
}

export async function saveTheme(theme) {
  const user = auth.currentUser;
  if (!user) return;
  await setDoc(doc(db, 'users', user.uid), { theme }, { merge: true });
  document.body.classList.toggle('dark', theme === 'dark');
}