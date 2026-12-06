/* ============================================================
   IMPORTS
   ============================================================ */
import { db } from './firebase.js';
import { runTransaction, doc, getDoc, getDocs, collection, writeBatch }
  from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';

/* ============================================================
   CONSTANTS
   ============================================================ */
export const ADMIN_UID = 'GFgTN6lJH4ODIIPJVqgjNWA41FA2';

/* ============================================================
   DRAW YEAR
   ============================================================ */
export async function getDrawYear() {
  const snap = await getDoc(doc(db, 'config', 'draw'));
  return snap.exists() ? (snap.data().year || new Date().getFullYear()) : new Date().getFullYear();
}

/* ============================================================
   MATCHING ALGORITHM
   (randomized backtracking; returns { drawerUid: draweeUid }
    or null if no valid full assignment exists)
   ============================================================ */
function findAssignment(people, partnerOf, lastYearAssignments) {
  const drawers = people.map(p => p.id);
  const drawees = people.map(p => p.id);
  const result = {};
  const used = new Set();

  function backtrack(i) {
    if (i === drawers.length) return true;
    const drawer = drawers[i];
    let candidates = drawees.filter(d =>
      !used.has(d) &&
      d !== drawer &&
      d !== partnerOf[drawer]
    );

    // Prefer people not drawn last year; fall back to all valid
    const preferred = candidates.filter(d => d !== lastYearAssignments[drawer]);
    if (preferred.length > 0) candidates = preferred;

    // Shuffle for randomness
    for (let k = candidates.length - 1; k > 0; k--) {
      const j = Math.floor(Math.random() * (k + 1));
      [candidates[k], candidates[j]] = [candidates[j], candidates[k]];
    }

    for (const d of candidates) {
      result[drawer] = d;
      used.add(d);
      if (backtrack(i + 1)) return true;
      used.delete(d);
      delete result[drawer];
    }
    return false;
  }

  return backtrack(0) ? result : null;
}

/* ============================================================
   COUNT 2-CYCLES
   Returns the number of reciprocal pairs in an assignment
   (A draws B AND B draws A). Lower is better.
   ============================================================ */
function countTwoCycles(assignment) {
  let count = 0;
  for (const [drawer, drawee] of Object.entries(assignment)) {
    if (assignment[drawee] === drawer) count++;
  }
  return count / 2; // each 2-cycle is counted twice
}

/* ============================================================
   RUN DRAW
   ============================================================ */
export async function runDraw(currentYear) {
  const usersSnap = await getDocs(collection(db, 'users'));
  const people = [];
  const partnerOf = {};
  usersSnap.forEach(d => {
    const u = d.data();
    people.push({ id: d.id, name: u.name, email: u.email });
    partnerOf[d.id] = u.partnerUid || '';
  });

  // Load last year's assignments for soft avoidance
  const lastYearSnap = await getDoc(doc(db, 'history', String(currentYear - 1)));
  const lastYearAssignments = lastYearSnap.exists()
    ? (lastYearSnap.data().assignments || {})
    : {};

  // Check if already drawn this year
  const alreadyDrawn = [];
  usersSnap.forEach(d => {
    const u = d.data();
    if (u.drawnUid && u.drawYear === currentYear) alreadyDrawn.push(d.id);
  });
  if (alreadyDrawn.length > 0) {
    throw new Error('ALREADY_DRAWN');
  }

    // Try several randomized matchings and keep the one with the
  // fewest reciprocal pairs (2-cycles). This makes "everyone
  // swaps with everyone" rare while still guaranteeing that a
  // full valid assignment is returned whenever one exists.
  let assignment = null;
  let bestCycleCount = Infinity;

  for (let attempt = 0; attempt < 30; attempt++) {
    const candidate = findAssignment(people, partnerOf, lastYearAssignments);
    if (!candidate) continue;
    const cycles = countTwoCycles(candidate);
    if (cycles < bestCycleCount) {
      bestCycleCount = cycles;
      assignment = candidate;
    }
    // Perfect: no reciprocal pairs. Stop early.
    if (bestCycleCount === 0) break;
  }

  if (!assignment) {
    throw new Error('NO_VALID_MATCHING');
  }

  // Sanity check: every drawer assigned, every drawee unique.
  const drawerCount = Object.keys(assignment).length;
  const uniqueDrawees = new Set(Object.values(assignment)).size;
  if (drawerCount !== people.length || uniqueDrawees !== people.length) {
    throw new Error('INVALID_ASSIGNMENT');
  }

  // Merge per-user fields so each document is written exactly once.
  // (Writing the same document twice in one batch causes
  // last-write-wins corruption of drawnUid / drawnBy.)
  const updates = {};
  Object.entries(assignment).forEach(([drawer, drawee]) => {
    updates[drawer] = updates[drawer] || {};
    updates[drawer].drawnUid = drawee;
    updates[drawer].drawYear = currentYear;

    updates[drawee] = updates[drawee] || {};
    updates[drawee].drawnBy = drawer;
    updates[drawee].drawYear = currentYear;
  });

  // Atomic write of all assignments + full history
  const batch = writeBatch(db);
  Object.entries(updates).forEach(([uid, fields]) => {
    batch.update(doc(db, 'users', uid), fields);
  });
  batch.set(doc(db, 'history', String(currentYear)), { assignments: assignment });
  await batch.commit();

  return assignment;
}

/* ============================================================
   CLEAR ALL DRAWS (keep year)
   ============================================================ */
export async function clearAllDraws(currentYear) {
  const usersSnap = await getDocs(collection(db, 'users'));
  const batch = writeBatch(db);
  usersSnap.forEach(d => {
    batch.update(doc(db, 'users', d.id), {
      drawnUid: '', drawnBy: '', drawYear: null
    });
  });
  await batch.commit();
  return currentYear;
}

/* ============================================================
   RESET ALL DRAWS + ROLL YEAR
   ============================================================ */
export async function resetAllAndRollYear(currentYear) {
  const nextYear = currentYear + 1;
  const usersSnap = await getDocs(collection(db, 'users'));

  // Firestore batches cap at 500 writes; family-sized groups are well under this
  const batch = writeBatch(db);
  usersSnap.forEach(d => {
    batch.update(doc(db, 'users', d.id), {
      drawnUid: '', drawnBy: '', drawYear: null
    });
  });
  batch.set(doc(db, 'config', 'draw'), { year: nextYear });
  await batch.commit();

  return nextYear;
}

/* ============================================================
   DRAW STATUS
   ============================================================ */
export async function getDrawStatus(currentUid, currentYear) {
  const usersSnap = await getDocs(collection(db, 'users'));
  let assignedCount = 0;
  let myDraweeUid = '';

  usersSnap.forEach(d => {
    const u = d.data();
    if (u.drawnUid && u.drawYear === currentYear) {
      assignedCount++;
      if (d.id === currentUid) myDraweeUid = u.drawnUid;
    }
  });

  return {
    assignedCount,
    total: usersSnap.size,
    myDraweeUid,
    isDrawn: !!myDraweeUid
  };
}