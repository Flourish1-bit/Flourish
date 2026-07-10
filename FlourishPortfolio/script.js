/* ══════════════════════════════════════════════
   THEME TOGGLE — light (default) / dark background
══════════════════════════════════════════════ */
const root         = document.documentElement;
const themeToggle   = document.getElementById('themeToggle');
const themeIcon     = themeToggle ? themeToggle.querySelector('.theme-icon') : null;

function applyTheme(theme) {
  root.setAttribute('data-theme', theme);
  if (themeIcon) themeIcon.textContent = theme === 'dark' ? '☀' : '☾';
  themeToggle && themeToggle.setAttribute(
    'aria-label',
    theme === 'dark' ? 'Switch to light background' : 'Switch to dark background'
  );
}

/* respect a saved preference, otherwise default to light */
const savedTheme = localStorage.getItem('flor-theme') || 'light';
applyTheme(savedTheme);

themeToggle && themeToggle.addEventListener('click', () => {
  const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  localStorage.setItem('flor-theme', next);
});

/* ══════════════════════════════════════════════
   HEADER — frosted glass on scroll
══════════════════════════════════════════════ */
const header = document.getElementById('header');
window.addEventListener('scroll', () => {
  header.classList.toggle('scrolled', window.scrollY > 30);
});

/* ══════════════════════════════════════════════
   SCROLL REVEAL — Intersection Observer
══════════════════════════════════════════════ */
const revealEls = document.querySelectorAll('[data-reveal], [data-reveal-delay]');
const revealObs = new IntersectionObserver(
  (entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObs.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12, rootMargin: '0px 0px -48px 0px' }
);
revealEls.forEach(el => revealObs.observe(el));

/* stagger child cards */
document.querySelectorAll('.cards, .projects-grid').forEach(grid => {
  const children = grid.querySelectorAll('.skill-card, .project-card');
  children.forEach((card, i) => {
    card.style.transitionDelay = `${i * 0.07}s`;
    card.style.opacity = '0';
    card.style.transform = 'translateY(28px)';
    card.style.transition = 'opacity 0.55s ease, transform 0.55s ease';
  });

  const gridObs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        children.forEach(card => {
          card.style.opacity = '1';
          card.style.transform = 'translateY(0)';
        });
        gridObs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });

  gridObs.observe(grid);
});

/* ══════════════════════════════════════════════════════════
   PREMIUM CURSOR  —  HERO SECTION ONLY
   ──────────────────────────────────────────────────────────
   1. Tiny white dot     — snaps instantly to pointer
   2. Blue ring          — smoothly lerps behind it (lag)
   3. Glow trail dots    — spaced ≥ 68 px apart, fade out
   4. Click ripple burst — expands & vanishes on mousedown
══════════════════════════════════════════════════════════ */
const hero   = document.querySelector('.hero');
const canvas = document.getElementById('cursor-canvas');
const ctx    = canvas.getContext('2d');

/* ── state ── */
let inHero   = false;

/* trail: each entry has canvas-relative coords + age data */
let trailDots   = [];
let lastSpawnX  = null;
let lastSpawnY  = null;
const SPAWN_GAP = 68;   // px — keeps dots clearly visible & separated

/* ripples on click */
let ripples = [];

/* ── canvas sizing ── */
function resizeCanvas() {
  canvas.width  = hero.offsetWidth;
  canvas.height = hero.offsetHeight;
}
resizeCanvas();
new ResizeObserver(resizeCanvas).observe(hero);

/* ── mouse tracking ── */
document.addEventListener('mousemove', (e) => {
  if (!inHero) return;

  /* hero-relative coords for canvas */
  const rect = hero.getBoundingClientRect();
  const hx   = e.clientX - rect.left;
  const hy   = e.clientY - rect.top;

  /* spawn a trail dot only if far enough from the last one */
  if (lastSpawnX === null) {
    lastSpawnX = hx;
    lastSpawnY = hy;
  } else {
    const dist = Math.hypot(hx - lastSpawnX, hy - lastSpawnY);
    if (dist >= SPAWN_GAP) {
      /* hue alternates softly between teal & cyan — professional accent pair */
      const hue = trailDots.length % 2 === 0 ? 173 : 190;
      trailDots.push({
        x:      hx,
        y:      hy,
        alpha:  0.92,
        radius: 6.5,
        decay:  0.009,   /* slow: ~100 frames → ~1.7 s lifetime */
        hue
      });
      lastSpawnX = hx;
      lastSpawnY = hy;
    }
  }
});

/* ── enter / leave hero ── */
hero.addEventListener('mouseenter', () => { inHero = true; });

hero.addEventListener('mouseleave', () => {
  inHero    = false;
  lastSpawnX = null;
  lastSpawnY = null;
});

/* ── click ripple ── */
hero.addEventListener('mousedown', (e) => {
  const rect = hero.getBoundingClientRect();
  ripples.push({
    x:         e.clientX - rect.left,
    y:         e.clientY - rect.top,
    radius:    0,
    alpha:     0.7,
    maxRadius: 72
  });
});

/* ══ ANIMATION LOOP ══ */
function render() {
  requestAnimationFrame(render);

  /* canvas: trail + ripples ── */
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  /* ── trail dots ── */
  trailDots = trailDots.filter(d => d.alpha > 0.01);

  trailDots.forEach(d => {
    /* outer glow halo */
    const grad = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.radius * 4.5);
    grad.addColorStop(0,   `hsla(${d.hue}, 88%, 72%, ${d.alpha * 0.55})`);
    grad.addColorStop(0.5, `hsla(${d.hue}, 80%, 62%, ${d.alpha * 0.18})`);
    grad.addColorStop(1,   `hsla(${d.hue}, 75%, 55%, 0)`);

    ctx.beginPath();
    ctx.arc(d.x, d.y, d.radius * 4.5, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    /* core dot */
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
    ctx.fillStyle   = `hsla(${d.hue}, 92%, 76%, ${d.alpha})`;
    ctx.shadowColor = `hsla(${d.hue}, 90%, 65%, ${d.alpha * 0.9})`;
    ctx.shadowBlur  = 16;
    ctx.fill();
    ctx.shadowBlur = 0;

    /* age it */
    d.alpha  -= d.decay;
    d.radius += 0.06;   /* gentle bloom */
  });

  /* ── click ripples ── */
  ripples = ripples.filter(r => r.alpha > 0.01);

  ripples.forEach(r => {
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(94, 213, 199, ${r.alpha})`;
    ctx.lineWidth   = 2;
    ctx.shadowColor = `rgba(13, 148, 136, ${r.alpha * 0.7})`;
    ctx.shadowBlur  = 10;
    ctx.stroke();
    ctx.shadowBlur = 0;

    /* second inner ripple — slightly smaller, slight delay feel */
    if (r.radius > 12) {
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius * 0.55, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(165, 232, 224, ${r.alpha * 0.4})`;
      ctx.lineWidth   = 1;
      ctx.stroke();
    }

    r.radius += 2.8;
    r.alpha  -= 0.022;
  });
}
render();


/* ══════════════════════════════════════════════
   PROJECT FILTER
══════════════════════════════════════════════ */
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    const filter = btn.dataset.filter;
    document.querySelectorAll('.project-card').forEach(card => {
      const show = filter === 'all' || card.dataset.category === filter;
      card.style.transition = 'opacity 0.3s ease, transform 0.3s ease';

      if (show) {
        card.classList.remove('hidden');
        requestAnimationFrame(() => {
          card.style.opacity   = '1';
          card.style.transform = 'translateY(0)';
        });
      } else {
        card.style.opacity   = '0';
        card.style.transform = 'translateY(16px)';
        setTimeout(() => card.classList.add('hidden'), 280);
      }
    });
  });
});

/* ══════════════════════════════════════════════
   CONTACT FORM
══════════════════════════════════════════════ */
function handleSubmit(btn) {
  const fname   = document.getElementById('fname').value.trim();
  const email   = document.getElementById('email').value.trim();
  const message = document.getElementById('message').value.trim();
  const msg     = document.getElementById('form-msg');

  if (!fname || !email || !message) {
    msg.style.color   = '#f87171';
    msg.textContent   = 'Please fill in your name, email, and message.';
    return;
  }

  btn.textContent   = 'Sending…';
  btn.disabled      = true;
  btn.style.opacity = '0.7';

  setTimeout(() => {
    btn.textContent   = 'Message Sent ✓';
    btn.style.opacity = '1';
    msg.style.color   = '#4ade80';
    msg.textContent   = 'Thanks! I\'ll get back to you shortly.';
    ['fname','lname','email','subject','message'].forEach(id => {
      document.getElementById(id).value = '';
    });
    setTimeout(() => {
      btn.textContent = 'Send Message →';
      btn.disabled    = false;
      msg.textContent = '';
    }, 4000);
  }, 1200);
}

/* ══════════════════════════════════════════════
   BACK TO TOP
══════════════════════════════════════════════ */
const backToTop = document.getElementById('backToTop');
window.addEventListener('scroll', () => {
  backToTop.classList.toggle('visible', window.scrollY > 400);
});
backToTop.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});
