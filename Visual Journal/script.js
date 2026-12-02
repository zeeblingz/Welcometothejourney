document.addEventListener('DOMContentLoaded', () => {
  const pagePath = window.location.pathname;

  // --- 1. MAIN MENU & SUBMENU NAVIGATION ---
  const menuContainer = document.querySelector('.menu-dropdown-container');
  const menuBtn = document.querySelector('.menu-btn');

  if (menuBtn && menuContainer) {
    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      menuContainer.classList.toggle('open');
    });

    menuContainer.addEventListener('click', (e) => {
      e.stopPropagation();
    });

    window.addEventListener('click', () => {
      menuContainer.classList.remove('open');
    });
  }

  // --- 2. FOLDER REVEAL BUTTONS (SLIDE LATER FOLDERS DOWN) ---
  const addFolderBtn = document.getElementById('add-folder-btn');
  const stackContainer = document.querySelector('.stack-container');

  // Alternating (selang-seling) folder images
  const YELLOW_FOLDER_SRC = 'Illustration 20261126.PNG';
  const PINK_FOLDER_SRC = 'Illustration 20261125.PNG';
  const NOTE_IMG_SRC = 'Illustration 20261022 16.PNG';

  const getZ = (el) => parseFloat(getComputedStyle(el).zIndex) || 0;

  document.querySelectorAll('.reveal-btn').forEach((btn) => {
    if (!btn.dataset.openText) {
      btn.dataset.openText = btn.textContent.trim();
    }
  });

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.reveal-btn');
    if (!btn) return;

    const card = btn.closest('.folder-card');
    if (!card) return;

    if (!btn.dataset.openText) {
      btn.dataset.openText = btn.textContent.trim();
    }

    const allCards = Array.from(document.querySelectorAll('.folder-card'));
    const allBtns = Array.from(document.querySelectorAll('.reveal-btn'));
    const cardIndex = allCards.indexOf(card);
    const currentZ = getZ(card);

    // All folders after this one in the stack (e.g. Folder 2 -> Folder 3, 4, ...; Folder 3 -> Folder 4, 5, ...)
    let laterCards = allCards.filter(
      (other, idx) => idx > cardIndex && getZ(other) >= currentZ
    );

    // Fallback if this is already the last folder in the stack
    if (laterCards.length === 0) {
      laterCards = [card];
    }

    const alreadyOpen = laterCards.every((c) => c.classList.contains('slid-down'));

    allCards.forEach((c) => c.classList.remove('slid-down'));
    allBtns.forEach((b) => {
      if (b.dataset.openText) b.textContent = b.dataset.openText;
    });

    if (!alreadyOpen) {
      laterCards.forEach((c) => c.classList.add('slid-down'));
      btn.textContent = btn.dataset.activeLabel || 'Close';
    }
  });

  // --- 3. CLOUD SYNC & FETCH SETUP (JSONbin.io) ---
  const BIN_ID = '6b0fa66f75de94618d3c913c';
  const API_KEY = '$2a$10$ZQvRbCZlHXV3wH8D3s70SO1kMHyAX1tyTqYYi5w/xJWR2qjvpNdt.';
  const API_URL = `https://api.jsonbin.io/v3/b/6b0fa66f75de94618d3c913c`;

  const extraFoldersStorageKey = `portfolio_extra_folders_${pagePath}`;
  const editBtn = document.getElementById('edit-toggle-btn');
  const saveBtn = document.getElementById('save-cloud-btn');

  let isEditing = false;
  let cloudCache = {};

  const getTextElements = () => document.querySelectorAll('.persistent-text');

  const syncEditStateOnElement = (el) => {
    if (!el) return;
    if (isEditing) {
      el.setAttribute('contenteditable', 'true');
      el.style.border = '2px dashed #2563eb';
      el.style.padding = '4px';
    } else {
      el.setAttribute('contenteditable', 'false');
      el.style.border = 'none';
      el.style.padding = '0';
    }
  };

  const bindFrameWrapper = (wrapper, fallbackIndex) => {
    if (!wrapper || wrapper.dataset.frameBound === 'true') return;
    wrapper.dataset.frameBound = 'true';

    const target = wrapper.querySelector('.photo-target');
    const uploader = wrapper.querySelector('.file-uploader');
    const photo = wrapper.querySelector('.uploaded-photo');
    const prompt = wrapper.querySelector('.upload-prompt');

    let modeBtn = wrapper.querySelector('.frame-mode-btn');
    if (!modeBtn) {
      modeBtn = document.createElement('button');
      modeBtn.className = 'frame-mode-btn';
      modeBtn.type = 'button';
      modeBtn.textContent = 'Mode: Auto';
      wrapper.appendChild(modeBtn);
    }

    const frameId = wrapper.id || `frame_${fallbackIndex}`;
    const modeStorageKey = `portfolio_mode_${pagePath}_frame_${frameId}`;
    const photoKey =
      wrapper.getAttribute('data-photo-key') || `photo_${pagePath}_${frameId}`;
    wrapper.setAttribute('data-photo-key', photoKey);

    if (cloudCache[photoKey] && photo) {
      photo.src = cloudCache[photoKey];
      photo.style.display = 'block';
      if (prompt) prompt.style.display = 'none';
    }

    const applyMode = (mode) => {
      wrapper.classList.remove('mode-landscape', 'mode-portrait');
      if (mode === 'mode-landscape') {
        wrapper.classList.add('mode-landscape');
        modeBtn.textContent = 'Mode: Landscape';
      } else if (mode === 'mode-portrait') {
        wrapper.classList.add('mode-portrait');
        modeBtn.textContent = 'Mode: Portrait';
      } else {
        modeBtn.textContent = 'Mode: Auto';
      }
    };

    const savedMode = localStorage.getItem(modeStorageKey);
    if (savedMode) {
      applyMode(savedMode);
    }

    modeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();

      let nextMode = 'mode-landscape';
      if (wrapper.classList.contains('mode-landscape')) {
        nextMode = 'mode-portrait';
      } else if (wrapper.classList.contains('mode-portrait')) {
        nextMode = 'mode-auto';
      }

      applyMode(nextMode);
      localStorage.setItem(modeStorageKey, nextMode);
    });

    if (target && uploader) {
      target.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (isEditing) {
          uploader.click();
        } else {
          alert('Turn ON Edit Mode at the bottom right to upload or change photos.');
        }
      });

      uploader.addEventListener('change', (event) => {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');

            const MAX_WIDTH = 800;
            const MAX_HEIGHT = 800;
            let width = img.width;
            let height = img.height;

            if (width > height) {
              if (width > MAX_WIDTH) {
                height *= MAX_WIDTH / width;
                width = MAX_WIDTH;
              }
            } else {
              if (height > MAX_HEIGHT) {
                width *= MAX_HEIGHT / height;
                height = MAX_HEIGHT;
              }
            }

            canvas.width = width;
            canvas.height = height;
            ctx.drawImage(img, 0, 0, width, height);

            const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.8);

            if (photo) {
              photo.src = compressedDataUrl;
              photo.style.display = 'block';
            }
            if (prompt) {
              prompt.style.display = 'none';
            }

            wrapper.setAttribute('data-new-image', compressedDataUrl);
          };
          img.src = e.target.result;
        };
        reader.readAsDataURL(file);
        event.target.value = '';
      });
    }
  };

  document.querySelectorAll('.frame-wrapper').forEach((wrapper, index) => {
    bindFrameWrapper(wrapper, index);
  });

  const buildFolderFrame = (frameId, slotClass) => {
    const frameDiv = document.createElement('div');
    frameDiv.className = `frame-wrapper folder-frame ${slotClass}`;
    frameDiv.id = frameId;
    frameDiv.setAttribute('data-photo-key', `photo_${pagePath}_${frameId}`);

    const modeBtn = document.createElement('button');
    modeBtn.className = 'frame-mode-btn';
    modeBtn.type = 'button';
    modeBtn.textContent = 'Mode: Auto';

    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/*';
    fileInput.className = 'file-input-hidden file-uploader';

    const photoTarget = document.createElement('div');
    photoTarget.className = 'photo-target';

    const uploadedPhoto = document.createElement('img');
    uploadedPhoto.className = 'uploaded-photo';
    uploadedPhoto.src = '';
    uploadedPhoto.alt = '';
    uploadedPhoto.style.display = 'none';

    const uploadPrompt = document.createElement('span');
    uploadPrompt.className = 'upload-prompt';

    photoTarget.appendChild(uploadedPhoto);
    photoTarget.appendChild(uploadPrompt);

    const baseFrameImg = document.createElement('img');
    baseFrameImg.src = 'Illustration 20261022 17.PNG';
    baseFrameImg.alt = 'My custom paper';
    baseFrameImg.className = 'base-frame-img';

    frameDiv.appendChild(modeBtn);
    frameDiv.appendChild(fileInput);
    frameDiv.appendChild(photoTarget);
    frameDiv.appendChild(baseFrameImg);

    return frameDiv;
  };

  const getSavedExtraFolders = () => {
    try {
      const raw = localStorage.getItem(extraFoldersStorageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  };

  const saveExtraFolderRecord = (record) => {
    const current = getSavedExtraFolders();
    if (!current.some((item) => item.folderId === record.folderId)) {
      current.push(record);
      localStorage.setItem(extraFoldersStorageKey, JSON.stringify(current));
    }
  };

  let extraCount = 0;

  const createExtraFolderCard = (config) => {
    if (!stackContainer) return null;

    const seq = config.seq;
    const orderIndex = config.orderIndex;
    const folderNumber = String(orderIndex).padStart(2, '0');
    const folderId = config.folderId;
    const noteId = config.noteId;
    const isYellow = orderIndex % 2 === 1;
    const folderSrc = config.folderSrc || (isYellow ? YELLOW_FOLDER_SRC : PINK_FOLDER_SRC);

    const existingCards = Array.from(document.querySelectorAll('.folder-card'));
    const lastCard = existingCards[existingCards.length - 1];
    const lastTop = lastCard ? parseFloat(lastCard.style.top) || 790 : 790;
    const lastLeft = lastCard ? parseFloat(lastCard.style.left) || -35 : -35;
    const maxZ = existingCards.reduce((acc, c) => Math.max(acc, getZ(c)), 80);

    const card = document.createElement('div');
    card.className = 'folder-card custom-folder-card';
    card.id = folderId;
    card.style.top = `${lastTop + 110}px`;
    card.style.left = `${lastLeft + (orderIndex % 2 === 1 ? -4 : 4)}px`;
    card.style.zIndex = `${maxZ + 10}`;

    const bgImg = document.createElement('img');
    bgImg.src = folderSrc;
    bgImg.alt = `Folder ${folderNumber}`;
    bgImg.className = `folder-bg-img ${isYellow ? 'folder-bg-1' : 'folder-bg-2'}`;

    const revealBtn = document.createElement('button');
    revealBtn.type = 'button';
    revealBtn.className = 'reveal-btn';
    revealBtn.textContent = `Folder ${folderNumber}`;
    revealBtn.dataset.openText = `Folder ${folderNumber}`;
    revealBtn.dataset.activeLabel = `Close Folder ${folderNumber}`;
    revealBtn.style.top = '17px';
    revealBtn.style.left = '100px';

    const framesLayer = document.createElement('div');
    framesLayer.className = 'folder-frames-layer';

    const frameA = buildFolderFrame(`${folderId}-a`, 'folder-frame-a');
    const frameB = buildFolderFrame(`${folderId}-b`, 'folder-frame-b');
    const frameC = buildFolderFrame(`${folderId}-c`, 'folder-frame-c');

    const noteWrapper = document.createElement('div');
    noteWrapper.className = 'folder-note-wrapper';
    noteWrapper.id = noteId;

    const noteImg = document.createElement('img');
    noteImg.src = NOTE_IMG_SRC;
    noteImg.alt = `Folder ${folderNumber} Note`;
    noteImg.className = 'folder-note-img';

    const noteText = document.createElement('div');
    noteText.className = 'folder-note-text persistent-text';
    noteText.setAttribute('data-note-id', noteId);
    noteText.textContent = `Type your text here for folder ${folderNumber}...`;

    if (cloudCache[noteId] !== undefined) {
      noteText.innerHTML = cloudCache[noteId];
    }
    syncEditStateOnElement(noteText);

    noteWrapper.appendChild(noteImg);
    noteWrapper.appendChild(noteText);

    framesLayer.appendChild(frameA);
    framesLayer.appendChild(frameB);
    framesLayer.appendChild(frameC);
    framesLayer.appendChild(noteWrapper);

    card.appendChild(bgImg);
    card.appendChild(revealBtn);
    card.appendChild(framesLayer);

    stackContainer.appendChild(card);

    bindFrameWrapper(frameA, orderIndex * 10 + 1);
    bindFrameWrapper(frameB, orderIndex * 10 + 2);
    bindFrameWrapper(frameC, orderIndex * 10 + 3);

    return card;
  };

  const savedExtras = getSavedExtraFolders();
  savedExtras.forEach((item) => {
    if (typeof item.seq === 'number' && item.seq > extraCount) {
      extraCount = item.seq;
    }
    createExtraFolderCard(item);
  });

  if (addFolderBtn && stackContainer) {
    addFolderBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();

      extraCount += 1;
      const existingCards = document.querySelectorAll('.folder-card');
      const orderIndex = existingCards.length + 1;
      const isYellow = orderIndex % 2 === 1;
      const folderSrc = isYellow ? YELLOW_FOLDER_SRC : PINK_FOLDER_SRC;
      const folderId = `extra-folder-${extraCount}`;
      const noteId = `extra-folder-note-${extraCount}`;

      const record = {
        seq: extraCount,
        orderIndex,
        folderId,
        noteId,
        folderSrc,
      };

      createExtraFolderCard(record);
      saveExtraFolderRecord(record);
    });
  }

  fetch(API_URL, {
    headers: { 'X-Master-Key': API_KEY },
  })
    .then((response) => response.json())
    .then((data) => {
      const cloudData = data.record || {};
      cloudCache = cloudData;

      if (Array.isArray(cloudData[extraFoldersStorageKey])) {
        cloudData[extraFoldersStorageKey].forEach((item) => {
          if (!document.getElementById(item.folderId)) {
            if (typeof item.seq === 'number' && item.seq > extraCount) {
              extraCount = item.seq;
            }
            createExtraFolderCard(item);
            saveExtraFolderRecord(item);
          }
        });
      }

      getTextElements().forEach((el) => {
        const noteId = el.getAttribute('data-note-id');
        if (cloudData[noteId] !== undefined) {
          if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
            el.value = cloudData[noteId];
          } else {
            el.innerHTML = cloudData[noteId];
          }
        }
      });

      document.querySelectorAll('.frame-wrapper').forEach((wrapper, index) => {
        const frameId = wrapper.id || `frame_${index}`;
        const photoKey =
          wrapper.getAttribute('data-photo-key') || `photo_${pagePath}_${frameId}`;
        const photo = wrapper.querySelector('.uploaded-photo');
        const prompt = wrapper.querySelector('.upload-prompt');

        if (cloudData[photoKey] && photo) {
          photo.src = cloudData[photoKey];
          photo.style.display = 'block';
          if (prompt) prompt.style.display = 'none';
        }
      });
    })
    .catch((err) => console.error('Error loading cloud data:', err));

  // --- 4. TOGGLE EDIT MODE ---
  if (editBtn) {
    editBtn.addEventListener('click', () => {
      isEditing = !isEditing;
      getTextElements().forEach((el) => {
        syncEditStateOnElement(el);
      });

      if (isEditing) {
        editBtn.textContent = 'Edit Mode: ON';
        editBtn.style.background = '#dc2626';
        if (saveBtn) saveBtn.style.display = 'inline-block';
      } else {
        editBtn.textContent = '🔒 Edit Mode: OFF';
        editBtn.style.background = '#eb7b25';
        if (saveBtn) saveBtn.style.display = 'none';
      }
    });
  }

  // --- 5. SAVE CHANGES (TEXT + PHOTOS + EXTRA FOLDERS) TO JSONBIN CLOUD ---
  if (saveBtn) {
    saveBtn.addEventListener('click', () => {
      saveBtn.textContent = 'Saving...';

      fetch(API_URL, {
        headers: { 'X-Master-Key': API_KEY },
      })
        .then((res) => res.json())
        .then((existingData) => {
          const payload = existingData.record || {};

          payload[extraFoldersStorageKey] = getSavedExtraFolders();

          getTextElements().forEach((el) => {
            const noteId = el.getAttribute('data-note-id');
            payload[noteId] =
              el.tagName === 'TEXTAREA' || el.tagName === 'INPUT'
                ? el.value
                : el.innerHTML;
          });

          document.querySelectorAll('.frame-wrapper').forEach((wrapper, index) => {
            const frameId = wrapper.id || `frame_${index}`;
            const photoKey =
              wrapper.getAttribute('data-photo-key') || `photo_${pagePath}_${frameId}`;
            const newImg = wrapper.getAttribute('data-new-image');
            if (newImg) {
              payload[photoKey] = newImg;
            }
          });

          return fetch(API_URL, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'X-Master-Key': API_KEY,
            },
            body: JSON.stringify(payload),
          });
        })
        .then((response) => response.json())
        .then(() => {
          saveBtn.textContent = '💾 Save to Cloud';
          alert('Saved to cloud!');
        })
        .catch((err) => {
          console.error('Error saving to cloud:', err);
          saveBtn.textContent = '💾 Save to Cloud';
          alert('Error saving to cloud.');
        });
    });
  }
});