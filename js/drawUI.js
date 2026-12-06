/* ============================================================
   IMPORTS
   ============================================================ */
import { auth, db } from './firebase.js';
import { doc, getDoc }
  from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';
import {
  ADMIN_UID, getDrawYear, runDraw, clearAllDraws, resetAllAndRollYear, getDrawStatus
} from './draw.js';

/* ============================================================
   RENDER DRAW PAGE
   ============================================================ */
export async function renderDrawPage(uid) {
  const year = await getDrawYear();
  const status = await getDrawStatus(uid, year);

  const yearEl = document.getElementById('draw-current-year');
  const statusEl = document.getElementById('draw-status');
  const drawBtn = document.getElementById('draw-btn');
  const resetBtn = document.getElementById('reset-draw-btn');
  const viewBtn = document.getElementById('draw-view-wishlist-btn');

  yearEl.textContent = String(year);

  // Everyone sees who they got (if drawn)
  if (status.isDrawn) {
    const chosenSnap = await getDoc(doc(db, 'users', status.myDraweeUid));
    const chosen = chosenSnap.exists() ? chosenSnap.data() : {};
    const label = (chosen.name && chosen.name.trim() !== '')
      ? chosen.name : (chosen.email || 'Unknown');
    statusEl.textContent = 'You are shopping for: ';
    const nameStrong = document.createElement('strong');
    nameStrong.textContent = label;
    statusEl.appendChild(nameStrong);
    viewBtn.classList.remove('hidden');
    viewBtn.dataset.uid = status.myDraweeUid;
  } else {
    statusEl.textContent = 'The draw has not been run yet. Check back soon.';
    viewBtn.classList.add('hidden');
    viewBtn.dataset.uid = '';
  }

  // Admin-only controls
  const clearBtn = document.getElementById('clear-draws-btn');
  const progressEl = document.getElementById('draw-progress');
  if (uid === ADMIN_UID) {
    drawBtn.classList.remove('hidden');
    resetBtn.classList.remove('hidden');
    clearBtn.classList.remove('hidden');
    progressEl.textContent = `${status.assignedCount} of ${status.total} assigned this year`;
  } else {
    drawBtn.classList.add('hidden');
    resetBtn.classList.add('hidden');
    clearBtn.classList.add('hidden');
    progressEl.textContent = '';
  }
}

/* ============================================================
   SETUP HANDLERS
   ============================================================ */
export function setupDrawHandlers(onChanged) {
  setupRunDrawHandler(onChanged);
  setupClearDrawsHandler(onChanged);
  setupResetAndRollHandler(onChanged);
  setupViewWishlistHandler(onChanged);
}

/* ============================================================
   RUN DRAW
   ============================================================ */
function setupRunDrawHandler(onChanged) {
  document.getElementById('draw-btn').addEventListener('click', async () => {
    const user = auth.currentUser;
    if (!user || user.uid !== ADMIN_UID) return;
    const year = await getDrawYear();
    try {
      await runDraw(year);
      await renderDrawPage(user.uid);
      if (onChanged) onChanged();
    } catch (e) {
      const statusEl = document.getElementById('draw-status');
      if (e.message === 'ALREADY_DRAWN') {
        statusEl.textContent = `The draw has already been run for ${year}. Reset first to redraw.`;
      } else if (e.message === 'NO_VALID_MATCHING') {
        statusEl.textContent = 'No valid assignment exists. Check partner settings and headcount.';
      } else {
        statusEl.textContent = 'Draw failed. Please try again.';
        console.error(e);
      }
    }
  });
}

/* ============================================================
   CLEAR ALL DRAWS (KEEP YEAR)
   ============================================================ */
function setupClearDrawsHandler(onChanged) {
  document.getElementById('clear-draws-btn').addEventListener('click', async () => {
    const user = auth.currentUser;
    if (!user || user.uid !== ADMIN_UID) return;
    const year = await getDrawYear();
    const confirmed = confirm(
      `This will clear ALL draws for ${year} but keep the year at ${year}.\n\n` +
      `History for ${year} will be overwritten on the next draw.\n\n` +
      `Are you sure?`
    );
    if (!confirmed) return;

    try {
      await clearAllDraws(year);
      await renderDrawPage(user.uid);
      if (onChanged) onChanged();
    } catch (e) {
      document.getElementById('draw-status').textContent = 'Clear failed. Please try again.';
      console.error(e);
    }
  });
}

/* ============================================================
   RESET ALL DRAWS + ROLL YEAR
   ============================================================ */
function setupResetAndRollHandler(onChanged) {
  document.getElementById('reset-draw-btn').addEventListener('click', async () => {
    const user = auth.currentUser;
    if (!user || user.uid !== ADMIN_UID) return;
    const year = await getDrawYear();
    const confirmed = confirm(
      `This will clear ALL draws for ${year} and roll the global year to ${year + 1}.\n\n` +
      `History for ${year} will be kept for next year's avoidance.\n\n` +
      `Are you sure?`
    );
    if (!confirmed) return;

    try {
      const nextYear = await resetAllAndRollYear(year);
      await renderDrawPage(user.uid);
      if (onChanged) onChanged();
      console.log('Reset complete. New year:', nextYear);
    } catch (e) {
      document.getElementById('draw-status').textContent = 'Reset failed. Please try again.';
      console.error(e);
    }
  });
}

/* ============================================================
   VIEW WISHLIST
   ============================================================ */
function setupViewWishlistHandler(onChanged) {
  document.getElementById('draw-view-wishlist-btn').addEventListener('click', (e) => {
    const uid = e.target.dataset.uid;
    if (uid && onChanged) onChanged(uid);
  });
}