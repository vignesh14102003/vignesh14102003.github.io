// Portfolio interactions. Vanilla JavaScript, no dependencies.
(() => {
  'use strict';

  const root = document.documentElement;
  const header = document.getElementById('header');
  const menu = document.getElementById('nav-menu');
  const navToggle = document.getElementById('nav-toggle');
  const themeToggle = document.getElementById('theme-toggle');
  const toast = document.getElementById('toast');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  document.getElementById('year').textContent = new Date().getFullYear();

  /* ---------- Mobile menu ---------- */
  function setMenu(open) {
    menu.classList.toggle('open', open);
    header.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  navToggle.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('open')) {
      setMenu(false);
      navToggle.focus();
    }
  });
  document.addEventListener('click', e => { if (!header.contains(e.target)) setMenu(false); });
  window.matchMedia('(min-width: 1041px)').addEventListener('change', () => setMenu(false));

  /* ---------- Theme ---------- */
  function applyTheme(theme) {
    root.dataset.theme = theme;
    themeToggle.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`);
    document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#070b16' : '#f7f9fc';
  }
  applyTheme(root.dataset.theme);
  themeToggle.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem('theme', next); } catch (e) { /* storage blocked */ }
    drawNetwork();
  });

  /* ---------- Header state and active nav link ---------- */
  const navLinks = [...menu.querySelectorAll('a[href^="#"]')];
  const sections = navLinks.map(a => document.querySelector(a.getAttribute('href')));

  function onScroll() {
    header.classList.toggle('scrolled', window.scrollY > 10);
    const atBottom = window.innerHeight + window.scrollY >= root.scrollHeight - 2;
    let current = -1;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= window.innerHeight * 0.35) current = i;
    });
    if (atBottom) current = sections.length - 1;
    navLinks.forEach((link, i) => {
      if (i === current) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Scroll reveal ---------- */
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(el => observer.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('visible'));
  }

  /* ---------- Toast, CV and copy email ---------- */
  let toastTimer;
  function notify(message) {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 4000);
  }

  // Until the CV file is added, say so instead of downloading a 404 page.
  // The check needs http(s); when opened from disk the link behaves normally.
  document.querySelectorAll('[data-cv]').forEach(link => {
    link.addEventListener('click', async e => {
      if (location.protocol === 'file:') return;
      e.preventDefault();
      try {
        const res = await fetch(link.href, { method: 'HEAD', cache: 'no-store' });
        if (!res.ok) throw new Error('missing');
        const a = document.createElement('a');
        a.href = link.href;
        a.download = '';
        a.click();
      } catch (err) {
        notify('The CV will be available soon. Please email me for a copy.');
      }
    });
  });

  document.querySelectorAll('[data-copy]').forEach(button => {
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        notify('Email address copied.');
      } catch (err) {
        notify('Copy failed. The address is shown below the buttons.');
      }
    });
  });

  /* ---------- Profile photo fallback ---------- */
  const photo = document.querySelector('[data-photo]');
  const dropPhoto = () => photo.remove();
  if (photo.complete && photo.naturalWidth === 0) dropPhoto();
  else photo.addEventListener('error', dropPhoto);

  /* ---------- Hero background: a slowly drifting network ---------- */
  const canvas = document.getElementById('network');
  const ctx = canvas.getContext('2d');
  let points = [], width = 0, height = 0, frame = 0, onScreen = true;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(Math.round((width * height) / 18000), 70);
    points = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25
    }));
    drawNetwork();
  }

  function drawNetwork() {
    ctx.clearRect(0, 0, width, height);
    const color = getComputedStyle(root).getPropertyValue('--accent').trim();
    ctx.fillStyle = ctx.strokeStyle = color;
    points.forEach((p, i) => {
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.4, 0, Math.PI * 2);
      ctx.fill();
      for (let j = i + 1; j < points.length; j++) {
        const q = points[j];
        const d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < 130) {
          ctx.globalAlpha = (1 - d / 130) * 0.3;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.stroke();
        }
      }
    });
    ctx.globalAlpha = 1;
  }

  function tick() {
    points.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > width) p.vx *= -1;
      if (p.y < 0 || p.y > height) p.vy *= -1;
    });
    drawNetwork();
    frame = requestAnimationFrame(tick);
  }

  // Animate only while visible and only if the visitor allows motion.
  function updateAnimation() {
    cancelAnimationFrame(frame);
    if (onScreen && !document.hidden && !reducedMotion.matches) frame = requestAnimationFrame(tick);
  }

  let resizeTimer;
  let lastWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === lastWidth) return; // ignore mobile address-bar height changes
    lastWidth = window.innerWidth;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 150);
  });
  document.addEventListener('visibilitychange', updateAnimation);
  reducedMotion.addEventListener('change', updateAnimation);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      updateAnimation();
    }).observe(canvas);
  }
  resize();
  updateAnimation();
})();
