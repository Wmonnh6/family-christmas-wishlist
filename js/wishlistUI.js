import { getWishlist, ensureWishlist, updateGift, deleteGift }
  from './wishlistData.js';

export async function renderWishlist(uid) {
  const listEl = document.getElementById('wishlist-list');
  listEl.innerHTML = '';

  let items = await getWishlist(uid);
  if (items === null) {
    items = await ensureWishlist(uid);
  }

  items.forEach((item, index) => {
    const li = document.createElement('li');
    renderViewMode(li, item, index, uid);
    listEl.appendChild(li);
  });
}

function renderViewMode(li, item, index, uid) {
  li.innerHTML = '';

  const titleSpan = document.createElement('span');
  titleSpan.textContent = item.title;
  li.appendChild(titleSpan);

  if (item.link) {
    li.appendChild(document.createTextNode(' — '));
    const linkEl = document.createElement('a');
    linkEl.href = item.link;
    linkEl.textContent = 'View';
    linkEl.target = '_blank';
    linkEl.rel = 'noopener noreferrer';
    li.appendChild(linkEl);
  }

  if (item.description) {
    const descDiv = document.createElement('div');
    descDiv.textContent = item.description;
    descDiv.classList.add('gift-description');
    li.appendChild(descDiv);
  }

  const editBtn = document.createElement('button');
  editBtn.textContent = '✎';
  editBtn.classList.add('edit-btn');
  editBtn.addEventListener('click', () => renderEditMode(li, item, index, uid));
  li.appendChild(editBtn);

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

function renderEditMode(li, item, index, uid) {
  li.innerHTML = '';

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