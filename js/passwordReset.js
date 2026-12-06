/* ============================================================
   IMPORTS
   ============================================================ */
import { auth } from './firebase.js';
import { sendPasswordResetEmail }
  from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';

/* ============================================================
   REQUEST PASSWORD RESET
   Sends Firebase's built-in reset email.
   Returns { success: true } on send, or { success: false, code }
   on failure. Note: Firebase does not reveal whether the email
   is registered (by design), so a "success" here only means the
   request was accepted, not that the address exists.
   ============================================================ */
export async function requestPasswordReset(email) {
  try {
    await sendPasswordResetEmail(auth, email);
    return { success: true };
  } catch (error) {
    return { success: false, code: error.code };
  }
}