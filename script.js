/* ═══════════════════════════════════════════════════════════
   DINESH REDDY — PORTFOLIO | script.js  (Harsh-style)
   ═══════════════════════════════════════════════════════════ */

'use strict';

/* ── SCROLL PROGRESS BAR ── */
const progressBar = document.createElement('div');
progressBar.id = 'scrollProgress';
document.body.prepend(progressBar);

window.addEventListener('scroll', () => {
  const total = document.body.scrollHeight - window.innerHeight;
  progressBar.style.width = (total > 0 ? (window.scrollY / total) * 100 : 0) + '%';
}, { passive: true });

/* ── NAVBAR scroll opacity ── */
const nav = document.getElementById('nav');
window.addEventListener('scroll', () => {
  // nav has mix-blend-mode:difference so no bg needed
}, { passive: true });

/* ── HAMBURGER MOBILE MENU ── */
const hamburger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobileMenu');
const mobileClose = document.getElementById('mobileClose');

hamburger?.addEventListener('click', () => mobileMenu.classList.add('open'));
mobileClose?.addEventListener('click', () => mobileMenu.classList.remove('open'));
document.querySelectorAll('.mobile-link').forEach(l => {
  l.addEventListener('click', () => mobileMenu.classList.remove('open'));
});

/* ── VIDEO — AUTO-SCROLL WHEN VIDEO ENDS & AUTO-UNMUTE ON INTERACTION ── */
const heroVideo = document.getElementById('heroVideo');

if (heroVideo) {
  heroVideo.addEventListener('ended', () => {
    // Video finished playing → smoothly scroll to About section
    const about = document.getElementById('about');
    if (about) {
      about.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  // Fallback: if video fails to load/play, allow normal scroll
  heroVideo.addEventListener('error', () => {
    console.warn('Intro video failed to load.');
  });

  const soundToggle = document.getElementById('soundToggle');
  const soundIcon = document.getElementById('soundIcon');
  
  const mutePath = 'M3.63 3.63L2.22 5.04L7.18 10H3v4h4l5 5v-6.18l4.73 4.73c-.63.48-1.34.86-2.13 1.07v2.02c1.33-.28 2.53-.94 3.52-1.84l2.13 2.13l1.41-1.41L3.63 3.63zM12 4L9.91 6.09L12 8.18V4zm4.5 8c0-.88-.26-1.69-.7-2.38l1.48-1.48C18.25 9.38 19 10.6 19 12c0 2.62-1.64 4.86-3.97 5.72v-2.06c1.17-.74 1.97-2.05 1.97-3.66z';
  const unmutePath = 'M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z';

  const updateSoundIcon = () => {
    if (soundIcon) {
      const path = soundIcon.querySelector('path');
      if (path) {
        path.setAttribute('d', heroVideo.muted ? mutePath : unmutePath);
      }
    }
  };

  const toggleSound = (e) => {
    if (e) e.stopPropagation();
    heroVideo.muted = !heroVideo.muted;
    updateSoundIcon();
    if (!heroVideo.muted) {
      heroVideo.play().catch(err => console.log("Playback resumed with sound:", err));
    }
  };

  if (soundToggle) {
    soundToggle.addEventListener('click', toggleSound);
  }

  // Unmute on first user interaction to bypass browser autoplay sound restrictions
  const unmuteVideo = () => {
    if (heroVideo.muted) {
      heroVideo.muted = false;
      heroVideo.play().catch(err => console.log("Playback resumed with sound:", err));
      updateSoundIcon();
    }
    document.removeEventListener('click', unmuteVideo);
    document.removeEventListener('keydown', unmuteVideo);
    document.removeEventListener('touchstart', unmuteVideo);
  };

  document.addEventListener('click', unmuteVideo);
  document.addEventListener('keydown', unmuteVideo);
  document.addEventListener('touchstart', unmuteVideo);
}

/* ── HERO PARALLAX ── */
const heroHint   = document.getElementById('heroScrollHint');
const heroPinImg = document.getElementById('heroImg');

window.addEventListener('scroll', () => {
  const sy = window.scrollY;
  // Subtle parallax on video
  if (heroVideo) {
    heroVideo.style.transform = `translateY(${sy * 0.25}px)`;
  }
  // Pinned photo parallax (slower)
  if (heroPinImg) {
    heroPinImg.parentElement.style.transform = `translateY(${sy * -0.1}px)`;
  }
  // Fade out scroll hint
  if (heroHint) {
    heroHint.style.opacity = Math.max(0, 1 - sy / 200);
  }
}, { passive: true });



/* ── STICKY PROJECT CARDS — scale down when next card stacks on top ── */
function updateProjectCards() {
  const cards = document.querySelectorAll('.project-card');
  const total = cards.length;
  const vpH   = window.innerHeight;

  cards.forEach((card, i) => {
    const rect = card.getBoundingClientRect();
    // How much of this card is "buried" by scrolling past it
    const progress = Math.max(0, Math.min(1, -rect.top / (vpH * 0.6)));
    const scale    = 1 - progress * 0.05 * (total - 1 - i) / total;
    const bright   = 1 - progress * 0.3;
    card.style.transform = `scale(${Math.max(scale, 0.88)})`;
    card.style.filter    = `brightness(${Math.max(bright, 0.6)})`;
  });
}

window.addEventListener('scroll', updateProjectCards, { passive: true });
updateProjectCards();

/* ── SCROLL REVEAL with stagger ── */
const revealEls = document.querySelectorAll('.fade-in');

const revealObs = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const delay = parseInt(entry.target.dataset.delay || 0);
      setTimeout(() => entry.target.classList.add('visible'), delay);
      revealObs.unobserve(entry.target);
    }
  });
}, { threshold: 0.08, rootMargin: '0px 0px -50px 0px' });

revealEls.forEach(el => revealObs.observe(el));

/* ── MARQUEE hover pause ── */
const marqueeTrack = document.getElementById('marqueeTrack');
const imgMarquee   = document.getElementById('imgMarquee');

[marqueeTrack, imgMarquee].forEach(track => {
  if (!track) return;
  track.addEventListener('mouseenter', () => track.style.animationPlayState = 'paused');
  track.addEventListener('mouseleave', () => track.style.animationPlayState = 'running');
});

/* ── CURSOR custom dot ── */
const cursorDot = document.createElement('div');
cursorDot.style.cssText = `
  position:fixed; width:8px; height:8px; border-radius:50%;
  background:#fff; pointer-events:none; z-index:99999;
  transform:translate(-50%,-50%);
  transition: transform .15s ease, width .2s ease, height .2s ease;
  mix-blend-mode: difference;
`;
const cursorRing = document.createElement('div');
cursorRing.style.cssText = `
  position:fixed; width:36px; height:36px; border-radius:50%;
  border:1px solid rgba(255,255,255,0.4); pointer-events:none; z-index:99998;
  transform:translate(-50%,-50%);
  transition: left .12s ease, top .12s ease;
  mix-blend-mode: difference;
`;
document.body.append(cursorDot, cursorRing);

let cx = 0, cy = 0;
document.addEventListener('mousemove', e => {
  cx = e.clientX; cy = e.clientY;
  cursorDot.style.left  = cx + 'px';
  cursorDot.style.top   = cy + 'px';
  cursorRing.style.left = cx + 'px';
  cursorRing.style.top  = cy + 'px';
});

// Enlarge cursor on hoverable elements
document.querySelectorAll('a, button, .pc-link-btn, .contact-link').forEach(el => {
  el.addEventListener('mouseenter', () => {
    cursorDot.style.transform = 'translate(-50%,-50%) scale(3)';
    cursorRing.style.transform = 'translate(-50%,-50%) scale(1.5)';
    cursorRing.style.borderColor = 'rgba(255,255,255,0.7)';
  });
  el.addEventListener('mouseleave', () => {
    cursorDot.style.transform = 'translate(-50%,-50%) scale(1)';
    cursorRing.style.transform = 'translate(-50%,-50%) scale(1)';
    cursorRing.style.borderColor = 'rgba(255,255,255,0.4)';
  });
});

/* ── PAGE LOAD ENTRANCE ── */
window.addEventListener('load', () => {
  document.body.style.opacity = '0';
  document.body.style.transition = 'opacity .6s ease';
  requestAnimationFrame(() => { document.body.style.opacity = '1'; });

  // Hero name entrance
  const heroName = document.querySelector('.hero-name');
  if (heroName) {
    heroName.style.opacity = '0';
    heroName.style.transform = 'translateY(40px)';
    heroName.style.transition = 'opacity .9s ease .3s, transform .9s ease .3s';
    requestAnimationFrame(() => {
      heroName.style.opacity = '1';
      heroName.style.transform = 'translateY(0)';
    });
  }

  // Hero roles & tagline
  document.querySelectorAll('.hero-role, .hero-loc, .hero-tagline').forEach((el, i) => {
    el.style.opacity = '0';
    el.style.transition = `opacity .7s ease ${.4 + i*.1}s`;
    requestAnimationFrame(() => { el.style.opacity = '1'; });
  });
});

/* ── ACTIVE NAV LINK ── */
const sections = document.querySelectorAll('section[id]');
const navAs    = document.querySelectorAll('.nav-links a');

window.addEventListener('scroll', () => {
  let cur = '';
  sections.forEach(s => {
    if (window.scrollY >= s.offsetTop - 150) cur = s.id;
  });
  navAs.forEach(a => {
    a.style.opacity = a.getAttribute('href') === '#' + cur ? '1' : '.7';
    a.style.fontWeight = a.getAttribute('href') === '#' + cur ? '700' : '500';
  });
}, { passive: true });
