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
        tabButtons.forEach(btn => btn.classList.remove('active'));
        button.classList.add('active');
        const offset = index * -100;
        sliderTrack.style.transform = `translateX(${offset}vw)`;
      });
    });
  }


  // --- 3. CLOUD SYNC & FETCH SETUP (JSONbin.io) ---
  const BIN_ID = '6af19ae5ac6210605a7956ee';
  const API_KEY = '$2a$10$ZQvRbCZlHXV3wH8D3s70SO1kMHyAX1tyTqYYi5w/xJWR2qjvpNdt.';
  const API_URL = `https://api.jsonbin.io/v3/b/6af19ae5ac6210605a7956ee`;

  const textElements = document.querySelectorAll('.persistent-text');
  const wrappers = document.querySelectorAll('.frame-wrapper');
  const editBtn = document.getElementById('edit-toggle-btn');
  const saveBtn = document.getElementById('save-cloud-btn');
  
  let isEditing = false;

  // Fetch all saved text AND photos automatically from the cloud when anyone opens the site
  fetch(API_URL, {
      headers: { 'X-Master-Key': API_KEY }
  })
  .then(response => response.json())
  .then(data => {
      const cloudData = data.record || {};
      
      // Load text notes
      textElements.forEach(el => {
          const noteId = el.getAttribute('data-note-id');
          if (cloudData[noteId] !== undefined) {
              if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
                  el.value = cloudData[noteId];
              } else {
                  el.innerHTML = cloudData[noteId];
              }
          }
      });

      // Load photos into frames for everyone
      wrappers.forEach((wrapper, index) => {
          const frameId = wrapper.id || `frame_${index}`;
          const photoKey = `photo_${pagePath}_${frameId}`;
          const photo = wrapper.querySelector('.uploaded-photo');
          const prompt = wrapper.querySelector('.upload-prompt');

          if (cloudData[photoKey]) {
              photo.src = cloudData[photoKey];
              photo.style.display = 'block';
              if (prompt) prompt.style.display = 'none';
          }
      });
  })
  .catch(err => console.error('Error loading cloud data:', err));


  // --- 4. PHOTO UPLOAD FRAMES & MODE SWITCHING ---
  wrappers.forEach((wrapper, index) => {
    const target = wrapper.querySelector('.photo-target');
    const uploader = wrapper.querySelector('.file-uploader');
    const photo = wrapper.querySelector('.uploaded-photo');
    const prompt = wrapper.querySelector('.upload-prompt');
    const modeBtn = wrapper.querySelector('.frame-mode-btn');

    const frameId = wrapper.id || `frame_${index}`;
    const photoKey = `photo_${pagePath}_${frameId}`;
    const modeStorageKey = `portfolio_mode_${pagePath}_frame_${frameId}`;

    // Restore saved mode (Auto, Landscape, Portrait)
    const savedMode = localStorage.getItem(modeStorageKey);
    if (savedMode && modeBtn) {
      wrapper.classList.add(savedMode);
      if (savedMode === 'mode-landscape') modeBtn.textContent = 'Mode: Landscape';
      else if (savedMode === 'mode-portrait') modeBtn.textContent = 'Mode: Portrait';
      else modeBtn.textContent = 'Mode: Auto';
    }

    // Mode toggle button click logic
    if (modeBtn) {
      modeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!wrapper.classList.contains('mode-landscape') && !wrapper.classList.contains('mode-portrait')) {
          wrapper.classList.add('mode-landscape');
          modeBtn.textContent = 'Mode: Landscape';
          localStorage.setItem(modeStorageKey, 'mode-landscape');
        } else if (wrapper.classList.contains('mode-landscape')) {
          wrapper.classList.remove('mode-landscape');
          wrapper.classList.add('mode-portrait');
          modeBtn.textContent = 'Mode: Portrait';
          localStorage.setItem(modeStorageKey, 'mode-portrait');
        } else {
          wrapper.classList.remove('mode-portrait');
          modeBtn.textContent = 'Mode: Auto';
          localStorage.setItem(modeStorageKey, 'mode-auto');
        }
      });
    }

    // Connect click on photo target to file uploader input
    if (target && uploader) {
      target.addEventListener('click', (e) => {
        e.stopPropagation();
        if (isEditing) { // Only allow changing photos when Edit Mode is ON
          uploader.click();
        } else {
          alert('Turn ON Edit Mode at the bottom right to upload or change photos.');
        }
      });

      uploader.addEventListener('change', (event) => {
        const file = event.target.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
              // Create a hidden canvas to resize and compress the image
              const canvas = document.createElement('canvas');
              const ctx = canvas.getContext('2d');

              // Max dimensions to keep cloud storage safe from file size limits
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

              // Compress into a clean JPEG at 80% quality
              const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.8);

              photo.src = compressedDataUrl;
              photo.style.display = 'block';
              if (prompt) prompt.style.display = 'none';

              // Save the compressed string so "Save to Cloud" can push it
              wrapper.setAttribute('data-new-image', compressedDataUrl);
            };
            img.src = e.target.result;
          };
          reader.readAsDataURL(file);
        }
      });
    }
  });


  // --- 5. TOGGLE EDIT MODE ---
  if (editBtn) {
      editBtn.addEventListener('click', () => {
          isEditing = !isEditing;
          textElements.forEach(el => {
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
              saveBtn.style.display = 'inline-block';
          } else {
              editBtn.textContent = 'Edit Mode: OFF';
              editBtn.style.background = '#eb7b25';
              saveBtn.style.display = 'none';
          }
      });
  }


  // --- 6. SAVE CHANGES (TEXT + PHOTOS) TO JSONBIN CLOUD ---
  if (saveBtn) {
      saveBtn.addEventListener('click', () => {
          saveBtn.textContent = 'Saving...';

          // 1. Fetch current cloud data first so we don't overwrite other fields
          fetch(API_URL, {
              headers: { 'X-Master-Key': API_KEY }
          })
          .then(res => res.json())
          .then(existingData => {
              let payload = existingData.record || {};

              // 2. Add text changes
              textElements.forEach(el => {
                  const noteId = el.getAttribute('data-note-id');
                  payload[noteId] = (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') ? el.value : el.innerHTML;
              });

              // 3. Add any newly uploaded photos
              wrappers.forEach((wrapper, index) => {
                  const frameId = wrapper.id || `frame_${index}`;
                  const photoKey = `photo_${pagePath}_${frameId}`;
                  const newImg = wrapper.getAttribute('data-new-image');
                  if (newImg) {
                      payload[photoKey] = newImg;
                  }
              });

              // 4. Push updated payload to JSONbin
              return fetch(API_URL, {
                  method: 'PUT',
                  headers: {
                      'Content-Type': 'application/json',
                      'X-Master-Key': API_KEY
                  },
                  body: JSON.stringify(payload)
              });
          })
          .then(response => response.json())
          .then(() => {
              alert('Saved successfully to the cloud! Everyone can now see your updates.');
              saveBtn.textContent = 'Save to Cloud';
              editBtn.click(); // Turn off edit mode
          })
          .catch(err => {
              alert('Failed to save to cloud.');
              console.error(err);
              saveBtn.textContent = 'Save to Cloud';
          });
      });
  }
});