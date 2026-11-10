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


  // --- 3. PHOTO UPLOAD FRAMES (Persistent with localStorage) ---
  const wrappers = document.querySelectorAll('.frame-wrapper');

  wrappers.forEach((wrapper, index) => {
    const target = wrapper.querySelector('.photo-target');
    const uploader = wrapper.querySelector('.file-uploader');
    const photo = wrapper.querySelector('.uploaded-photo');
    const prompt = wrapper.querySelector('.upload-prompt');
    const storageKey = `portfolio_img_${pagePath}_frame_${wrapper.id || index}`;

   if (photo) {
      // <-- NEWLY ADDED: Check if there's a saved local override from a previous test on this browser
      const savedImage = localStorage.getItem(storageKey);
      if (savedImage) {
        photo.src = savedImage;
      }
      
      // <-- NEWLY ADDED: Automatically display the image if a default src is provided in HTML
      if (photo.getAttribute('src') && photo.getAttribute('src') !== '') {
        photo.style.display = 'block';
        if (prompt) prompt.style.display = 'none';
      }
    }

    if (target && uploader) {
      target.addEventListener('click', () => {
        uploader.click();
      });

      uploader.addEventListener('change', (event) => {
        const file = event.target.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (e) => {
            const base64Data = e.target.result;
            photo.src = base64Data;
            photo.style.display = 'block';
            if (prompt) prompt.style.display = 'none';

            try {
              localStorage.setItem(storageKey, base64Data);
            } catch (err) {
              console.warn('Image too large for localStorage preview', err);
            }
          };
          reader.readAsDataURL(file);
        }
      });
    }
  });


  // --- 4. LIVE CLOUD EDITING & SYNC (JSONbin.io) ---
  // Replace these placeholders with your actual JSONbin credentials
  const BIN_ID = '6af19ae5ac6210605a7956ee';
  const API_KEY = '$2a$10$ZQvRbCZlHXV3wH8D3s70SO1kMHyAX1tyTqYYi5w/xJWR2qjvpNdt.';
  const API_URL = `https://api.jsonbin.io/v3/b/6af19ae5ac6210605a7956ee`;

  const textElements = document.querySelectorAll('.persistent-text');
  const editBtn = document.getElementById('edit-toggle-btn');
  const saveBtn = document.getElementById('save-cloud-btn');
  
  let isEditing = false;

  // Fetch text from the cloud automatically when anyone opens the site
  fetch(API_URL, {
      headers: { 'X-Master-Key': API_KEY }
  })
  .then(response => response.json())
  .then(data => {
      const cloudData = data.record;
      textElements.forEach(el => {
          const noteId = el.getAttribute('data-note-id');
          if (cloudData && cloudData[noteId] !== undefined) {
              if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
                  el.value = cloudData[noteId];
              } else {
                  el.innerHTML = cloudData[noteId];
              }
          }
      });
  })
  .catch(err => console.error('Error loading cloud text:', err));

  // Toggle Edit Mode on/off when you click the button
  if (editBtn) {
      editBtn.addEventListener('click', () => {
          isEditing = !isEditing;
          textElements.forEach(el => {
              if (isEditing) {
                  el.setAttribute('contenteditable', 'true');
                  el.style.border = '2px dashed #2563eb'; // Visual cue when editing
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

  // Save changes to JSONbin cloud when you click Save
  if (saveBtn) {
      saveBtn.addEventListener('click', () => {
          let payload = {};
          textElements.forEach(el => {
              const noteId = el.getAttribute('data-note-id');
              payload[noteId] = (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') ? el.value : el.innerHTML;
          });

          saveBtn.textContent = 'Saving...';

          fetch(API_URL, {
              method: 'PUT',
              headers: {
                  'Content-Type': 'application/json',
                  'X-Master-Key': API_KEY
              },
              body: JSON.stringify(payload)
          })
          .then(response => response.json())
          .then(() => {
              alert('Saved successfully! All visitors will now see your updates.');
              saveBtn.textContent = 'Save to Cloud';
              editBtn.click(); // Automatically turns off edit mode
          })
          .catch(err => {
              alert('Failed to save to cloud.');
              console.error(err);
              saveBtn.textContent = 'Save to Cloud';
          });
      });
  }
});