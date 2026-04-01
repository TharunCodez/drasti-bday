/**
 * ════════════════════════════════════════════════════════════════
 * Happy Birthday Drastii — Main Script
 *
 * Modules:
 *   1. Gallery    – Infinite scroll, center-focus, drag/touch
 *   2. Modal      – Premium image viewer with hearts & particles
 *   3. Animations – Intersection Observer staggered reveals
 *   4. Surprise   – Reveal + confetti
 * ════════════════════════════════════════════════════════════════
 */

(function () {
  'use strict';

  /* ──────────────────────────────────────────────
     CONFIGURATION
     ────────────────────────────────────────────── */

  /** Total number of images in photos/ folder (img1.jpg – imgN.jpg) */
  const TOTAL_IMAGES = 36;

  /** Gallery auto-scroll speed in pixels per frame (~60 fps) */
  const SCROLL_SPEED = 0.8;

  /** Gap between gallery images in px (must match CSS) */
  const IMG_GAP = 20;

  /** Whether to reduce effects on mobile for performance */
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
    || window.innerWidth <= 768;

  /* ──────────────────────────────────────────────
     1. GALLERY MODULE — Infinite Horizontal Scroll
     ──────────────────────────────────────────────

     Strategy:
     • Build two copies of the image set inside the track.
     • Use requestAnimationFrame to continuously translate the track.
     • When the translation equals one full set width, reset to 0.
     • Because the duplicate set fills the viewport during reset,
       there is NO visible jump or flicker.
     • Center-focus: throttled check marks images near the container
       center with a .focused class for CSS scale effect.
     • Drag scroll (desktop) and touch swipe (mobile) supported
       with momentum/inertia.
  */

  const track = document.getElementById('galleryTrack');
  const wrapper = track.parentElement;

  let imgWidth = 0;      // single image width (set after load)
  let singleSetWidth = 0; // total width of one copy of images
  let offset = 0;         // current translateX offset
  let autoScrolling = true;
  let rafId = null;

  // — Build images dynamically ——————————————————

  function buildGalleryImages() {
    const fragment = document.createDocumentFragment();

    // Create two copies for seamless loop
    for (let copy = 0; copy < 2; copy++) {
      for (let i = 1; i <= TOTAL_IMAGES; i++) {
        const img = document.createElement('img');
        img.src = `photos/img${i}.jpg`;
        img.alt = `Memory ${i}`;
        img.loading = copy === 0 ? 'eager' : 'lazy'; // first set eager
        img.draggable = false; // prevent native drag
        fragment.appendChild(img);
      }
    }

    track.appendChild(fragment);
  }

  // — Measure widths after images render ——————————

  function measureTrack() {
    const firstImg = track.querySelector('img');
    if (!firstImg) return;

    // Use the rendered width (CSS sets a fixed width)
    imgWidth = firstImg.offsetWidth + IMG_GAP;
    singleSetWidth = imgWidth * TOTAL_IMAGES;
  }

  // — Auto-scroll loop ———————————————————————————

  function scrollLoop() {
    if (autoScrolling) {
      offset -= SCROLL_SPEED;

      // Reset when we've scrolled exactly one full set
      if (Math.abs(offset) >= singleSetWidth) {
        offset += singleSetWidth;
      }

      track.style.transform = `translateX(${offset}px)`;
    }

    updateCenterFocus();
    rafId = requestAnimationFrame(scrollLoop);
  }

  // — Center-focus effect —————————————————————————
  // Throttled: only recalculates every 3 frames to stay smooth

  let focusFrame = 0;
  const FOCUS_THROTTLE = 3;

  function updateCenterFocus() {
    focusFrame++;
    if (focusFrame % FOCUS_THROTTLE !== 0) return;

    const wrapperRect = wrapper.getBoundingClientRect();
    const centerX = wrapperRect.left + wrapperRect.width / 2;
    const images = track.querySelectorAll('img');
    const threshold = imgWidth * 0.7;

    for (let i = 0, len = images.length; i < len; i++) {
      const rect = images[i].getBoundingClientRect();
      const imgCenter = rect.left + rect.width / 2;
      const dist = Math.abs(imgCenter - centerX);

      if (dist < threshold) {
        if (!images[i].classList.contains('focused')) {
          images[i].classList.add('focused');
        }
      } else {
        if (images[i].classList.contains('focused')) {
          images[i].classList.remove('focused');
        }
      }
    }
  }

  // — Pause / Resume ————————————————————————————

  function pauseAutoScroll() { autoScrolling = false; }
  function resumeAutoScroll() { autoScrolling = true; }

  // Desktop hover
  wrapper.addEventListener('mouseenter', pauseAutoScroll);
  wrapper.addEventListener('mouseleave', () => {
    if (!isDragging) resumeAutoScroll();
  });

  // Mobile touch
  wrapper.addEventListener('touchstart', pauseAutoScroll, { passive: true });
  wrapper.addEventListener('touchend', () => {
    setTimeout(resumeAutoScroll, 200);
  }, { passive: true });

  // — Drag scroll with momentum (desktop) ————————

  let isDragging = false;
  let dragStartX = 0;
  let dragStartOffset = 0;
  let velocity = 0;
  let lastDragX = 0;
  let lastDragTime = 0;

  wrapper.addEventListener('mousedown', (e) => {
    isDragging = true;
    pauseAutoScroll();
    dragStartX = e.clientX;
    dragStartOffset = offset;
    velocity = 0;
    lastDragX = e.clientX;
    lastDragTime = Date.now();
    wrapper.style.cursor = 'grabbing';
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartX;
    offset = dragStartOffset + dx;

    // Keep offset within bounds
    if (Math.abs(offset) >= singleSetWidth) {
      offset += (offset < 0 ? singleSetWidth : -singleSetWidth);
      dragStartOffset = offset - dx;
    }

    track.style.transform = `translateX(${offset}px)`;

    // Calculate velocity for momentum
    const now = Date.now();
    const dt = now - lastDragTime;
    if (dt > 0) {
      velocity = (e.clientX - lastDragX) / dt;
    }
    lastDragX = e.clientX;
    lastDragTime = now;
  });

  window.addEventListener('mouseup', () => {
    if (!isDragging) return;
    isDragging = false;
    wrapper.style.cursor = 'grab';

    // Apply momentum/inertia
    applyMomentum();
  });

  function applyMomentum() {
    const friction = 0.95;
    const minVelocity = 0.01;

    function step() {
      if (Math.abs(velocity) < minVelocity || isDragging) {
        resumeAutoScroll();
        return;
      }

      velocity *= friction;
      offset += velocity * 16; // ~16ms per frame

      if (Math.abs(offset) >= singleSetWidth) {
        offset += (offset < 0 ? singleSetWidth : -singleSetWidth);
      }

      track.style.transform = `translateX(${offset}px)`;
      requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
  }

  // — Touch drag (mobile) ————————————————————————

  let touchStartX = 0;
  let touchStartOffset = 0;

  wrapper.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
    touchStartOffset = offset;
  }, { passive: true });

  wrapper.addEventListener('touchmove', (e) => {
    const dx = e.touches[0].clientX - touchStartX;
    offset = touchStartOffset + dx;

    if (Math.abs(offset) >= singleSetWidth) {
      offset += (offset < 0 ? singleSetWidth : -singleSetWidth);
      touchStartOffset = offset - dx;
    }

    track.style.transform = `translateX(${offset}px)`;
  }, { passive: true });

  // — Image click → open modal ———————————————————

  track.addEventListener('click', (e) => {
    // Don't open modal if user was dragging
    if (Math.abs(velocity) > 0.05) return;
    const img = e.target.closest('img');
    if (img) openModal(img);
  });

  // — Gallery init ———————————————————————————————

  buildGalleryImages();

  // Wait for first image to load to get dimensions
  const firstImg = track.querySelector('img');
  if (firstImg) {
    if (firstImg.complete) {
      measureTrack();
      scrollLoop();
    } else {
      firstImg.addEventListener('load', () => {
        measureTrack();
        scrollLoop();
      });
    }
  }

  // Recalculate on resize
  window.addEventListener('resize', measureTrack);


  /* ──────────────────────────────────────────────
     2. MODAL MODULE — Premium Image Viewer
     ──────────────────────────────────────────────

     • On click: capture source image rect for transform-origin.
     • Smooth zoom-in from source position with CSS cubic-bezier
       overshoot (1 → 1.05 → 1 handled by the cubic-bezier curve).
     • Backdrop blur transitions in (not instant).
     • Floating hearts (max 12–15) with varied sizes/speeds/rotation.
     • Glow particles for soft pink ambiance.
     • Close: click overlay, ESC key, close button.
     • Locks background scroll.
  */

  const overlay   = document.getElementById('modalOverlay');
  const modalImg  = document.getElementById('modalImage');
  const modalClose = document.getElementById('modalClose');
  const heartsDiv = document.getElementById('modalHearts');

  function openModal(sourceImg) {
    // Set image source
    modalImg.src = sourceImg.src;

    // Calculate transform-origin from source image position
    const rect = sourceImg.getBoundingClientRect();
    const originX = ((rect.left + rect.width / 2) / window.innerWidth) * 100;
    const originY = ((rect.top + rect.height / 2) / window.innerHeight) * 100;
    modalImg.style.transformOrigin = `${originX}% ${originY}%`;

    // Show overlay
    overlay.classList.add('active');
    document.body.classList.add('modal-open');

    // Spawn hearts & particles
    spawnHearts();
    spawnGlowParticles();
  }

  function closeModal() {
    overlay.classList.remove('active');
    document.body.classList.remove('modal-open');

    // Clean up hearts & particles after transition
    setTimeout(() => {
      heartsDiv.innerHTML = '';
    }, 500);
  }

  // Close interactions
  modalClose.addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlay.classList.contains('active')) {
      closeModal();
    }
  });

  // — Floating Hearts ————————————————————————————
  // Max 12–15 hearts with varied size, speed, rotation. Cleaned up
  // automatically via animationend listener.

  const heartEmojis = ['💖', '💕', '💗', '💝', '🩷'];
  const MAX_HEARTS = isMobile ? 8 : 14;

  function spawnHearts() {
    for (let i = 0; i < MAX_HEARTS; i++) {
      const heart = document.createElement('div');
      heart.className = 'floating-heart';
      heart.textContent = heartEmojis[Math.floor(Math.random() * heartEmojis.length)];

      // Randomize position & animation properties
      heart.style.left = Math.random() * 100 + '%';
      heart.style.setProperty('--duration', (3 + Math.random() * 3) + 's');
      heart.style.setProperty('--delay', (Math.random() * 2) + 's');
      heart.style.setProperty('--rotation', (Math.random() * 90 - 45) + 'deg');
      heart.style.fontSize = (16 + Math.random() * 18) + 'px';

      heart.addEventListener('animationend', () => heart.remove());
      heartsDiv.appendChild(heart);
    }
  }

  // — Glow Particles ————————————————————————————

  const MAX_PARTICLES = isMobile ? 6 : 12;

  function spawnGlowParticles() {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = document.createElement('div');
      p.className = 'glow-particle';

      p.style.left = Math.random() * 100 + '%';
      p.style.top = Math.random() * 100 + '%';
      p.style.setProperty('--size', (4 + Math.random() * 8) + 'px');
      p.style.setProperty('--duration', (2.5 + Math.random() * 3) + 's');
      p.style.setProperty('--delay', (Math.random() * 2.5) + 's');
      p.style.setProperty('--dx', (Math.random() * 80 - 40) + 'px');
      p.style.setProperty('--dy', (-(30 + Math.random() * 80)) + 'px');

      p.addEventListener('animationend', () => p.remove());
      heartsDiv.appendChild(p);
    }
  }


  /* ──────────────────────────────────────────────
     3. SCROLL ANIMATIONS — Intersection Observer
     ──────────────────────────────────────────────

     Watches all .animate-on-scroll elements. When they enter the
     viewport, adds .visible. Staggered: elements with siblings get
     incremental --stagger-delay.
  */

  function initScrollAnimations() {
    const elements = document.querySelectorAll('.animate-on-scroll');

    // Group elements by parent for staggering
    const parentGroups = new Map();
    elements.forEach((el) => {
      const parent = el.parentElement;
      if (!parentGroups.has(parent)) parentGroups.set(parent, []);
      parentGroups.get(parent).push(el);
    });

    // Assign stagger delay
    parentGroups.forEach((children) => {
      children.forEach((child, idx) => {
        child.style.setProperty('--stagger-delay', (idx * 0.12) + 's');
      });
    });

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target); // fire once
        }
      });
    }, {
      threshold: 0.15,
      rootMargin: '0px 0px -40px 0px'
    });

    elements.forEach((el) => observer.observe(el));
  }

  initScrollAnimations();


  /* ──────────────────────────────────────────────
     4. SURPRISE MODULE — Reveal + Confetti
     ──────────────────────────────────────────────

     Button toggles a hidden message with scale + fade CSS transition.
     On first reveal, fires a lightweight confetti burst: ~50 small
     divs with random colors, trajectories, and spins. All pieces
     self-remove via animationend.
  */

  const surpriseBtn   = document.getElementById('surpriseBtn');
  const surpriseReveal = document.getElementById('surpriseReveal');
  const confettiBox   = document.getElementById('confettiContainer');
  let surpriseFired = false;

  surpriseBtn.addEventListener('click', () => {
    const isOpen = surpriseReveal.classList.contains('open');

    if (isOpen) {
      surpriseReveal.classList.remove('open');
      surpriseBtn.textContent = 'Don\'t click this 👀';
    } else {
      surpriseReveal.classList.add('open');
      surpriseBtn.textContent = 'I told you not to 😭💖';

      if (!surpriseFired) {
        fireConfetti();
        surpriseFired = true;
      }
    }
  });

  function fireConfetti() {
    const count = isMobile ? 35 : 55;
    const colors = ['#FFC0CB', '#FFD9E6', '#F7D794', '#ff9eb5', '#ffd1dc',
                    '#ffb6c1', '#fff0f5', '#f8c8dc', '#e8a0bf'];

    for (let i = 0; i < count; i++) {
      const piece = document.createElement('div');
      piece.className = 'confetti-piece';

      // Randomize each piece
      piece.style.left = Math.random() * 100 + 'vw';
      piece.style.setProperty('--w', (6 + Math.random() * 8) + 'px');
      piece.style.setProperty('--h', (8 + Math.random() * 10) + 'px');
      piece.style.setProperty('--color', colors[Math.floor(Math.random() * colors.length)]);
      piece.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px');
      piece.style.setProperty('--spin', (Math.random() * 1080) + 'deg');
      piece.style.setProperty('--fall-duration', (2.2 + Math.random() * 2) + 's');
      piece.style.setProperty('--fall-delay', (Math.random() * 0.8) + 's');
      piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';

      piece.addEventListener('animationend', () => piece.remove());
      confettiBox.appendChild(piece);
    }
  }

})();
