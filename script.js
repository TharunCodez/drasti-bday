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
  const SCROLL_SPEED = 1.8;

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

  let imgWidth = 0;       // single image rendered width + gap
  let singleSetWidth = 0; // total width of one copy of images
  let offset = 0;         // current translateX offset
  let rafId = null;

  // Smooth speed easing: currentSpeed lerps toward targetSpeed each frame
  // so pause/resume feels buttery instead of instant stop/start.
  let targetSpeed = SCROLL_SPEED;
  let currentSpeed = SCROLL_SPEED;
  const SPEED_LERP = 0.04; // lower = smoother transition

  // Drag state
  let isDragging = false;
  let dragStartX = 0;
  let dragStartOffset = 0;
  let dragTotalDistance = 0; // total px moved — used to distinguish click vs drag
  let velocity = 0;
  let lastDragX = 0;
  let lastDragTime = 0;
  let momentumRunning = false;

  // Cache gallery images NodeList (refreshed once after build)
  let galleryImages = [];

  // — Build images dynamically ——————————————————

  function buildGalleryImages() {
    const fragment = document.createDocumentFragment();

    // Create two copies for seamless loop
    for (let copy = 0; copy < 2; copy++) {
      for (let i = 1; i <= TOTAL_IMAGES; i++) {
        const img = document.createElement('img');
        img.src = `photos/img${i}.jpg`;
        img.alt = `Memory ${i}`;
        img.loading = copy === 0 ? 'eager' : 'lazy';
        img.draggable = false;
        fragment.appendChild(img);
      }
    }

    track.appendChild(fragment);
    galleryImages = track.querySelectorAll('img');
  }

  // — Measure widths after images render ——————————

  function measureTrack() {
    const firstImg = track.querySelector('img');
    if (!firstImg) return;
    imgWidth = firstImg.offsetWidth + IMG_GAP;
    singleSetWidth = imgWidth * TOTAL_IMAGES;
  }

  // — Wrap offset to stay within one-set range ————

  function wrapOffset() {
    if (singleSetWidth <= 0) return;
    // Modular wrap so offset always stays in [-singleSetWidth, 0)
    while (offset <= -singleSetWidth) offset += singleSetWidth;
    while (offset > 0) offset -= singleSetWidth;
  }

  // — Main animation loop ————————————————————————
  //   Runs every frame. Lerps speed, moves track, updates focus.

  function scrollLoop() {
    // Smooth speed easing
    currentSpeed += (targetSpeed - currentSpeed) * SPEED_LERP;

    // Only apply auto-movement when not dragging and no momentum
    if (!isDragging && !momentumRunning) {
      offset -= currentSpeed;
      wrapOffset();
    }

    track.style.transform = `translateX(${offset}px)`;
    updateCenterFocus();
    rafId = requestAnimationFrame(scrollLoop);
  }

  // — Center-focus effect —————————————————————————
  //   Smooth per-image inline scale based on distance from container
  //   center. No binary class toggle — scale interpolates continuously.

  let focusFrame = 0;
  const FOCUS_THROTTLE = 2; // run every 2nd frame

  function updateCenterFocus() {
    focusFrame++;
    if (focusFrame % FOCUS_THROTTLE !== 0) return;
    if (galleryImages.length === 0 || imgWidth === 0) return;

    const wrapperRect = wrapper.getBoundingClientRect();
    const centerX = wrapperRect.left + wrapperRect.width / 2;
    // The "radius" within which images get scaled up
    const focusRadius = imgWidth * 1.8;

    for (let i = 0, len = galleryImages.length; i < len; i++) {
      const el = galleryImages[i];
      const rect = el.getBoundingClientRect();
      const imgCenter = rect.left + rect.width / 2;
      const dist = Math.abs(imgCenter - centerX);

      if (dist < focusRadius) {
        // Smooth scale: 1.0 at edge → 1.12 at dead center
        const ratio = 1 - dist / focusRadius;           // 0 → 1
        const scale = 1 + ratio * 0.12;                  // 1.0 → 1.12
        const shadowOpacity = 0.25 + ratio * 0.15;       // stronger shadow near center
        el.style.transform = `scale(${scale})`;
        el.style.boxShadow = `0 12px 40px rgba(255,192,203,${shadowOpacity})`;
      } else {
        // Reset to default (CSS transition handles the easing)
        if (el.style.transform !== 'scale(1)') {
          el.style.transform = 'scale(1)';
          el.style.boxShadow = '';
        }
      }
    }
  }

  // — Pause / Resume (smooth easing) ————————————
  //   Instead of flipping a boolean, we set targetSpeed to 0 or
  //   SCROLL_SPEED and the lerp in scrollLoop does the rest.

  function pauseAutoScroll() { targetSpeed = 0; }
  function resumeAutoScroll() { targetSpeed = SCROLL_SPEED; }

  // Desktop hover — only pause if NOT dragging
  wrapper.addEventListener('mouseenter', () => {
    if (!isDragging) pauseAutoScroll();
  });
  wrapper.addEventListener('mouseleave', () => {
    if (!isDragging) resumeAutoScroll();
  });

  // Mobile touch pause/resume
  wrapper.addEventListener('touchstart', pauseAutoScroll, { passive: true });
  wrapper.addEventListener('touchend', () => {
    setTimeout(resumeAutoScroll, 300);
  }, { passive: true });

  // — Drag scroll with momentum (desktop) ————————

  wrapper.addEventListener('mousedown', (e) => {
    e.preventDefault(); // prevent text selection / image ghost
    isDragging = true;
    momentumRunning = false;
    dragStartX = e.clientX;
    dragStartOffset = offset;
    dragTotalDistance = 0;
    velocity = 0;
    lastDragX = e.clientX;
    lastDragTime = performance.now();
    wrapper.style.cursor = 'grabbing';
    pauseAutoScroll();
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartX;
    dragTotalDistance = Math.abs(dx);
    offset = dragStartOffset + dx;
    wrapOffset();
    track.style.transform = `translateX(${offset}px)`;

    // Calculate velocity for momentum
    const now = performance.now();
    const dt = now - lastDragTime;
    if (dt > 0) {
      velocity = (e.clientX - lastDragX) / dt; // px/ms
    }
    lastDragX = e.clientX;
    lastDragTime = now;
  });

  window.addEventListener('mouseup', () => {
    if (!isDragging) return;
    isDragging = false;
    wrapper.style.cursor = 'grab';
    applyMomentum();
  });

  function applyMomentum() {
    const friction = 0.95;
    const minVelocity = 0.008;
    momentumRunning = true;

    function step() {
      if (Math.abs(velocity) < minVelocity || isDragging) {
        momentumRunning = false;
        resumeAutoScroll();
        return;
      }

      velocity *= friction;
      offset += velocity * 16; // ~16ms per frame
      wrapOffset();
      track.style.transform = `translateX(${offset}px)`;
      requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
  }

  // — Touch drag (mobile) ————————————————————————

  let touchStartX = 0;
  let touchStartOffset = 0;
  let touchTotalDistance = 0;

  wrapper.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
    touchStartOffset = offset;
    touchTotalDistance = 0;
    momentumRunning = false;
    velocity = 0;
    lastDragX = e.touches[0].clientX;
    lastDragTime = performance.now();
  }, { passive: true });

  wrapper.addEventListener('touchmove', (e) => {
    const dx = e.touches[0].clientX - touchStartX;
    touchTotalDistance = Math.abs(dx);
    offset = touchStartOffset + dx;
    wrapOffset();
    track.style.transform = `translateX(${offset}px)`;

    const now = performance.now();
    const dt = now - lastDragTime;
    if (dt > 0) {
      velocity = (e.touches[0].clientX - lastDragX) / dt;
    }
    lastDragX = e.touches[0].clientX;
    lastDragTime = now;
  }, { passive: true });

  wrapper.addEventListener('touchend', () => {
    if (Math.abs(velocity) > 0.05) {
      applyMomentum();
    } else {
      resumeAutoScroll();
    }
  }, { passive: true });

  // — Image click → open modal ———————————————————
  //   Use dragTotalDistance to distinguish click from drag.
  //   A real click has almost zero drag distance.

  track.addEventListener('click', (e) => {
    if (dragTotalDistance > 6) return; // was a drag, not a click
    const img = e.target.closest('img');
    if (img) openModal(img);
  });

  // — Gallery init ———————————————————————————————

  buildGalleryImages();

  // Wait for first image to load to get dimensions, then start loop
  const firstImg = track.querySelector('img');
  if (firstImg) {
    const startGallery = () => { measureTrack(); scrollLoop(); };
    if (firstImg.complete) {
      startGallery();
    } else {
      firstImg.addEventListener('load', startGallery);
    }
    // Also start after a timeout in case image fails to load (broken src)
    setTimeout(() => {
      if (!rafId) { measureTrack(); scrollLoop(); }
    }, 1500);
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
