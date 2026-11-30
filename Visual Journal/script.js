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

  // --- 2. YEAR TAB SLIDER NAVIGATION ---
  const tabButtons = document.querySelectorAll('.tab-btn');
  const sliderTrack = document.querySelector('.slider-track');

  if (tabButtons && sliderTrack) {
    tabButtons.forEach((button, index) => {
      button.addEventListener('click', () => {
        tabButtons.forEach((btn) => btn.classList.remove('active'));
        button.classList.add('active');
        const offset = index * -100;
        sliderTrack.style.transform = `translateX(${offset}vw)`;
      });
    });
  }

  // --- 3. FOLDER REVEAL BUTTONS (SLIDE COVERING FOLDERS DOWN) ---
  const revealButtons = document.querySelectorAll('.reveal-btn');
  const folderCards = Array.from(document.querySelectorAll('.folder-card'));
  const getZ = (el) => parseFloat(getComputedStyle(el).zIndex) || 0;

  revealButtons.forEach((btn) => {
    const originalLabel = btn.textContent;

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();

      const parentCard = btn.closest('.folder-card');
      if (!parentCard) return;

      const parentZ = getZ(parentCard);
      const coveringCards = folderCards.filter(
        (card) => card !== parentCard && getZ(card) > parentZ
      );

      if (!coveringCards.length) return;

      const isAlreadyRevealed = coveringCards.every((c) =>
        c.classList.contains('slid-down')
      );

      folderCards.forEach((c) => c.classList.remove('slid-down'));
      revealButtons.forEach((b) => {
        if (b.dataset.originalLabel) b.textContent = b.dataset.originalLabel;
      });

      if (!isAlreadyRevealed) {
        if (!btn.dataset.originalLabel) {
          btn.dataset.originalLabel = originalLabel;
        }
        coveringCards.forEach((c) => c.classList.add('slid-down'));
        btn.textContent = 'Close';
      }
    });
  });

  // --- 4. CLOUD SYNC & FETCH SETUP (JSONbin.io) ---
  const BIN_ID = '6af715b7ac6210605a850c20';
  const API_KEY = '$2a$10$ZQvRbCZlHXV3wH8D3s70SO1kMHyAX1tyTqYYi5w/xJWR2qjvpNdt.';
  const API_URL = `https://api.jsonbin.io/v3/b/${BIN_ID}`;

  const textElements = document.querySelectorAll('.persistent-text');
  const wrappers = document.querySelectorAll('.frame-wrapper');
  const editBtn = document.getElementById('edit-toggle-btn');
  const saveBtn = document.getElementById('save-cloud-btn');

  let isEditing = false;

  fetch(API_URL, {
    headers: { 'X-Master-Key': API_KEY },
  })
    .then((response) => response.json())
    .then((data) => {
      const cloudData = data.record || {};

      textElements.forEach((el) => {
        const noteId = el.getAttribute('data-note-id');
        if (cloudData[noteId] !== undefined) {
          if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
            el.value = cloudData[noteId];
          } else {
            el.innerHTML = cloudData[noteId];
          }
        }
      });

      wrappers.forEach((wrapper, index) => {
        const frameId = wrapper.id || `frame_${index}`;
        const photoKey = `photo_${pagePath}_${frameId}`;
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

  // --- 5. PHOTO UPLOAD FRAMES & MODE SWITCHING ---
  wrappers.forEach((wrapper, index) => {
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

    const frameId = wrapper.id || `frame_${index}`;
    const modeStorageKey = `portfolio_mode_${pagePath}_frame_${frameId}`;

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
  });

  // --- 6. TOGGLE EDIT MODE ---
  if (editBtn) {
    editBtn.addEventListener('click', () => {
      isEditing = !isEditing;
      textElements.forEach((el) => {
        if (isEditing) {
          el.setAttribute('contenteditable', 'true');
          el.style.border = '2px dashed #2563eb';
          el.style.padding = '4px';
        } else {
          el.setAttribute('contenteditable', 'false');
          el.style.border = 'none';
          el.style.padding = '0';
        }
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

  // --- 7. SAVE CHANGES (TEXT + PHOTOS) TO JSONBIN CLOUD ---
  if (saveBtn) {
    saveBtn.addEventListener('click', () => {
      saveBtn.textContent = 'Saving...';

      fetch(API_URL, {
        headers: { 'X-Master-Key': API_KEY },
      })
        .then((res) => res.json())
        .then((existingData) => {
          const payload = existingData.record || {};

          textElements.forEach((el) => {
            const noteId = el.getAttribute('data-note-id');
            payload[noteId] =
              el.tagName === 'TEXTAREA' || el.tagName === 'INPUT'
                ? el.value
                : el.innerHTML;
          });

          wrappers.forEach((wrapper, index) => {
            const frameId = wrapper.id || `frame_${index}`;
            const photoKey = `photo_${pagePath}_${frameId}`;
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