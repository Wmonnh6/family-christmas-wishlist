/* ============================================================
   IMPORTS
   ============================================================ */
import { auth } from './firebase.js';
import {
  loadProfileData, populatePartnerSelect, saveDisplayName,
  savePartner, requestEmailChange, changePassword
} from './profile.js';

/* ============================================================
   RENDER PROFILE PAGE
   ============================================================ */
export async function renderProfile(uid) {
  const data = await loadProfileData(uid);

  document.getElementById('profile-name-input').value = data.name;
  document.getElementById('profile-email-display').textContent = data.email;
  document.getElementById('profile-email-input').value = '';
  document.getElementById('profile-password-input').value = '';
  document.getElementById('profile-current-password').value = '';
  document.getElementById('name-msg').textContent = '';
  document.getElementById('email-msg').textContent = '';
  document.getElementById('password-msg').textContent = '';
  document.getElementById('partner-msg').textContent = '';

  await populatePartnerSelect(uid, data.partnerUid);
}

/* ============================================================
   SETUP HANDLERS
   ============================================================ */
export function setupProfileHandlers(onNameChanged) {
  setupSaveNameHandler(onNameChanged);
  setupSavePartnerHandler();
  setupChangeEmailHandler();
  setupChangePasswordHandler();
}

/* ============================================================
   SAVE DISPLAY NAME
   ============================================================ */
function setupSaveNameHandler(onNameChanged) {
  document.getElementById('save-name-btn').addEventListener('click', async () => {
    const user = auth.currentUser;
    if (!user) return;
    const name = document.getElementById('profile-name-input').value.trim();
    await saveDisplayName(user.uid, name);
    document.getElementById('name-msg').textContent = 'Display name saved.';
    document.getElementById('name-msg').style.color = 'green';
    if (onNameChanged) onNameChanged(name || user.email);
  });
}

/* ============================================================
   SAVE PARTNER
   ============================================================ */
function setupSavePartnerHandler() {
  document.getElementById('save-partner-btn').addEventListener('click', async () => {
    const user = auth.currentUser;
    if (!user) return;
    const partnerUid = document.getElementById('profile-partner-select').value;
    await savePartner(user.uid, partnerUid);
    document.getElementById('partner-msg').textContent = 'Partner saved.';
    document.getElementById('partner-msg').style.color = 'green';
  });
}

/* ============================================================
   CHANGE EMAIL
   ============================================================ */
function setupChangeEmailHandler() {
  document.getElementById('change-email-btn').addEventListener('click', async () => {
    if (!auth.currentUser) return;
    const newEmail = document.getElementById('profile-email-input').value.trim();
    if (!newEmail) return;
    const result = await requestEmailChange(newEmail);
    const msg = document.getElementById('email-msg');
    if (result.success) {
      msg.textContent = 'Verification email sent. Check your new inbox to confirm.';
      msg.style.color = 'green';
    } else {
      msg.textContent = `Could not send verification: ${result.code}`;
      msg.style.color = 'red';
    }
  });
}

/* ============================================================
   CHANGE PASSWORD
   ============================================================ */
function setupChangePasswordHandler() {
  document.getElementById('change-password-btn').addEventListener('click', async () => {
    if (!auth.currentUser) return;
    const currentPw = document.getElementById('profile-current-password').value;
    const newPw = document.getElementById('profile-password-input').value;
    const msg = document.getElementById('password-msg');
    if (!currentPw || !newPw) {
      msg.textContent = 'Enter both current and new password.';
      msg.style.color = 'red';
      return;
    }
    const result = await changePassword(currentPw, newPw);
    if (result.success) {
      msg.textContent = 'Password updated.';
      msg.style.color = 'green';
      document.getElementById('profile-current-password').value = '';
      document.getElementById('profile-password-input').value = '';
    } else {
      msg.textContent = `Could not update password: ${result.code}`;
      msg.style.color = 'red';
    }
  });
}