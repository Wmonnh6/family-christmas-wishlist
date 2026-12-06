import { auth } from './firebase.js';
import { sendPasswordResetEmail }
  from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';

export async function requestPasswordReset(email) {
  try {
    await sendPasswordResetEmail(auth, email);
    return { success: true };
  } catch (error) {
    return { success: false, code: error.code };
  }
}