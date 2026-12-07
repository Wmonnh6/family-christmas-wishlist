/* ============================================================
   IMPORTS
   ============================================================ */
import { getWishlist, ensureWishlist, updateGift, deleteGift }
  from './wishlistData.js';

  /* ============================================================
   MODULE STATE
   Guards against overlapping renders (race conditions).
   ============================================================ */
let renderWishlistPromise = null;

/* ============================================================
   RENDER WISHLIST
   Fetches the current user's items (creating an empty doc if
   none exists yet) and renders each one in view mode.
   ============================================================ */
export async function renderWishlist(uid) {
  // If a render is already in flight, wait for it to finish first
  if (renderWishlistPromise) {
    try { await renderWishlistPromise; } catch { /* ignore */ }
  }

  renderWishlistPromise = (async () => {
    const listEl = document.getElementById('wishlist-list');
    listEl.innerHTML = '';

    let items = await getWishlist(uid);
    if (items === null) {
      items = await ensureWishlist(uid);
    }

    if (items.length === 0) {
      const li = document.createElement('li');
      li.textContent = 'No items yet. Add one with the + button.';
      listEl.appendChild(li);
      return;
    }

    items.forEach((item, index) => {
      const li = document.createElement('li');
      renderViewMode(li, item, index, uid);
      listEl.appendChild(li);
    });
  })();

  try {
    await renderWishlistPromise;
  } finally {
    renderWishlistPromise = null;
  }
}

/* ============================================================
   VIEW MODE
   Renders one item as: title [link] [description] [edit] [delete]
   ============================================================ */
function renderViewMode(li, item, index, uid) {
  li.innerHTML = '';

  /* ----------------------------------------------------------
     Title
     ---------------------------------------------------------- */
  const titleSpan = document.createElement('span');
  titleSpan.textContent = item.title;
  li.appendChild(titleSpan);

  /* ----------------------------------------------------------
     Optional product link
     ---------------------------------------------------------- */
  if (item.link) {
    li.appendChild(document.createTextNode(' — '));
    const linkEl = document.createElement('a');
    linkEl.href = item.link;
    linkEl.textContent = 'View';
    linkEl.target = '_blank';
    linkEl.rel = 'noopener noreferrer';
    li.appendChild(linkEl);
  }

  /* ----------------------------------------------------------
     Optional description
     ---------------------------------------------------------- */
  if (item.description) {
    const descDiv = document.createElement('div');
    descDiv.textContent = item.description;
    descDiv.classList.add('gift-description');
    li.appendChild(descDiv);
  }

  /* ----------------------------------------------------------
     Edit button (switches this row to edit mode)
     ---------------------------------------------------------- */
  const editBtn = document.createElement('button');
  editBtn.textContent = '✎';
  editBtn.classList.add('edit-btn');
  editBtn.addEventListener('click', () => renderEditMode(li, item, index, uid));
  li.appendChild(editBtn);

  /* ----------------------------------------------------------
     Delete button (with confirmation)
     ---------------------------------------------------------- */
  const deleteBtn = document.createElement('button');
  deleteBtn.textContent = '🗙';
  deleteBtn.classList.add('delete-btn');
  deleteBtn.addEventListener('click', async () => {
    const confirmed = confirm(`Delete "${item.title}" from your wishlist?`);
    if (!confirmed) return;
    await deleteGift(uid, index);
    await renderWishlist(uid);
  });
  li.appendChild(deleteBtn);
}

/* ============================================================
   EDIT MODE
   Replaces this row's contents with editable inputs for title,
   link, and description, plus Save and Cancel buttons.
   ============================================================ */
function renderEditMode(li, item, index, uid) {
  li.innerHTML = '';

  /* ----------------------------------------------------------
     Inputs
     ---------------------------------------------------------- */
  const titleInput = document.createElement('input');
  titleInput.type = 'text';
  titleInput.value = item.title;
  titleInput.placeholder = 'Gift name';

  const linkInput = document.createElement('input');
  linkInput.type = 'text';
  linkInput.value = item.link || '';
  linkInput.placeholder = 'Product link (optional)';

  const descInput = document.createElement('input');
  descInput.type = 'text';
  descInput.value = item.description || '';
  descInput.placeholder = 'Description (optional)';

  /* ----------------------------------------------------------
     Save button (writes changes, then re-renders)
     ---------------------------------------------------------- */
  const saveBtn = document.createElement('button');
  saveBtn.textContent = 'Save';
  saveBtn.classList.add('save-btn');
  saveBtn.addEventListener('click', async () => {
    const newTitle = titleInput.value.trim();
    if (!newTitle) return;
    await updateGift(uid, index, {
      title: newTitle,
      link: linkInput.value.trim(),
      description: descInput.value.trim()
    });
    await renderWishlist(uid);
  });

  /* ----------------------------------------------------------
     Cancel button (discards changes, re-renders)
     ---------------------------------------------------------- */
  const cancelBtn = document.createElement('button');
  cancelBtn.textContent = 'Cancel';
  cancelBtn.classList.add('cancel-btn');
  cancelBtn.addEventListener('click', () => {
    renderWishlist(uid);
  });

  li.appendChild(titleInput);
  li.appendChild(linkInput);
  li.appendChild(descInput);
  li.appendChild(saveBtn);
  li.appendChild(cancelBtn);
}