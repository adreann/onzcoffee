/* OnzCoffee landing — interactions */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = () => typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

  /* ---------- Nav: solid on scroll, hide on scroll down ---------- */
  const nav = document.querySelector('[data-nav]');
  let lastY = 0;
  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle('is-scrolled', y > 40);
    nav.classList.toggle('is-hidden', y > 600 && y > lastY && !document.body.classList.contains('menu-open'));
    lastY = y;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Active link follows the section in view
  const links = [...document.querySelectorAll('.nav__links a')];
  const sections = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach(s => io.observe(s));

  /* ---------- Mobile menu ---------- */
  const menu = document.querySelector('[data-menu]');
  const openBtn = document.querySelector('[data-menu-open]');
  const openMenu = () => {
    menu.hidden = false;
    document.body.classList.add('menu-open');
    document.body.style.overflow = 'hidden';
    openBtn.setAttribute('aria-expanded', 'true');
    if (hasGsap() && !reduce) {
      gsap.fromTo(menu, { xPercent: 100 }, { xPercent: 0, duration: .5, ease: 'expo.out' });
      gsap.fromTo(menu.querySelectorAll('.mmenu__links a'), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .6, stagger: .05, delay: .15, ease: 'expo.out' });
    }
    menu.querySelector('.mmenu__close').focus();
  };
  const closeMenu = () => {
    const done = () => { menu.hidden = true; document.body.classList.remove('menu-open'); document.body.style.overflow = ''; openBtn.setAttribute('aria-expanded', 'false'); };
    if (hasGsap() && !reduce) gsap.to(menu, { xPercent: 100, duration: .4, ease: 'expo.in', onComplete: done });
    else done();
  };
  openBtn.addEventListener('click', openMenu);
  menu.querySelectorAll('[data-menu-close]').forEach(el => el.addEventListener('click', closeMenu));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { closeMenu(); openBtn.focus(); } });

  /* ---------- Product slider ----------
     One continuous value `pos` (0 = first drink, 1 = second, …) drives every slide.
     A single rAF loop animates pos toward `target`; clicks, dots, keys, swipes and drags
     all just set `target`, so rapid input retargets the same motion instead of stacking
     transitions. Slides two steps away sit at opacity 0, so the wrap seam is never seen. */
  const DRINKS = [
    { name: 'Iced Oat Latte', cat: 'Iced · Signature', price: 'RM 14', word: 'Oat Latte', desc: 'Double espresso swirled through chilled oat milk. Creamy, nutty and endlessly refreshing.' },
    { name: 'Espresso Tonic', cat: 'Sparkling · Seasonal', price: 'RM 15', word: 'Tonic', desc: 'A bright Ethiopian shot floated over tonic and ice, finished with a twist of orange.' },
    { name: 'Cold Brew Reserve', cat: 'Cold · Slow-steeped', price: 'RM 13', word: 'Cold Brew', desc: 'Steeped for 18 hours in small batches. Smooth, chocolatey and naturally sweet.' },
    { name: 'Caramel Cortado', cat: 'Hot · House special', price: 'RM 12', word: 'Cortado', desc: 'Equal parts espresso and velvety milk, finished with our house-made salted caramel.' },
  ];
  const slider = document.querySelector('[data-slider]');
  const stage = slider.querySelector('[data-stage]');
  const slides = [...stage.querySelectorAll('[data-slide]')];
  const ghost = slider.querySelector('[data-ghost]');
  const info = slider.querySelector('[data-info]');
  const el = {
    cat: slider.querySelector('[data-cat]'), name: slider.querySelector('[data-name]'),
    desc: slider.querySelector('[data-desc]'), price: slider.querySelector('[data-price]'),
    counter: slider.querySelector('[data-counter]'),
  };
  const N = slides.length;
  const DURATION = reduce ? 0 : 760;
  const mod = n => ((n % N) + N) % N;
  const easeOutQuart = t => 1 - Math.pow(1 - t, 4);

  let pos = 0;          // rendered position (float)
  let target = 0;       // integer we are heading to (can go beyond N-1; it wraps)
  let from = 0, startTime = 0, raf = 0;
  let geo = { offset: 400, gap: 0 };

  const dots = DRINKS.map((d, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Show ${d.name}`);
    b.addEventListener('click', () => goTo(i));
    slider.querySelector('[data-dots]').appendChild(b);
    return b;
  });

  function measure() {
    const w = stage.clientWidth;
    const slideW = slides[0].offsetWidth;
    const mobile = w < 700;
    const sideScale = mobile ? .5 : .6;
    // Neighbours sit just clear of the active product, never overlapping it…
    const clear = slideW * (1 + sideScale) / 2 + (mobile ? 6 : 28);
    // …and on wide screens spread out toward the edges like the reference.
    geo = { offset: Math.max(clear, w * (mobile ? 0 : .29)), sideScale };
  }

  // Signed distance of slide i from the current position, wrapped to [-N/2, N/2)
  const dist = (i, p) => { let d = mod(i - p + N / 2) - N / 2; return d; };

  function render() {
    const { offset, sideScale } = geo;
    slides.forEach((s, i) => {
      const d = dist(i, pos);
      const ad = Math.abs(d);
      const near = Math.min(ad, 1);
      const far = Math.max(ad - 1, 0);                       // 0..1 between neighbour and hidden slot
      const scale = 1 - near * (1 - sideScale) - far * .2;
      const x = Math.sign(d) * offset * (near + far * .55);
      const opacity = ad <= 1 ? 1 - near * .5 : Math.max(0, .5 * (1 - far / .6));
      const bright = 1 - near * .42;
      const blur = near * 2.5 + far * 2;
      s.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) scale(${scale.toFixed(4)})`;
      s.style.opacity = opacity.toFixed(3);
      s.style.filter = `brightness(${bright.toFixed(3)}) blur(${blur.toFixed(2)}px)`;
      s.style.zIndex = String(100 - Math.round(ad * 10));
      s.style.visibility = opacity < .01 ? 'hidden' : 'visible';
      const role = ad < .5 ? 'active' : ad < 1.5 ? 'neighbour' : 'hidden';
      if (s.dataset.role !== role) {
        s.dataset.role = role;
        s.setAttribute('aria-hidden', String(role !== 'active'));
      }
    });
  }

  function tick() {
    const now = performance.now();
    const t = DURATION ? Math.min(1, (now - startTime) / DURATION) : 1;
    pos = from + (target - from) * easeOutQuart(t);
    render();
    raf = t < 1 ? requestAnimationFrame(tick) : 0;
    if (!raf) pos = target;
  }

  function animateTo(t) {
    target = t;
    from = pos;
    startTime = performance.now();
    cancelAnimationFrame(raf);           // one loop only: a new target replaces the running one
    raf = requestAnimationFrame(tick);
    syncUI();
  }

  // Keep the active product, text, counter and pagination on the same index — always `target`.
  let shown = -1, textTimer = 0;
  function syncUI() {
    const i = mod(target);
    dots.forEach((b, k) => b.setAttribute('aria-current', String(k === i)));
    el.counter.textContent = String(i + 1).padStart(2, '0');
    if (i === shown) return;
    const apply = () => {
      const d = DRINKS[mod(target)];         // read the latest target, never a stale one
      shown = mod(target);
      el.cat.textContent = `0${shown + 1} — ${d.cat}`;
      el.name.textContent = d.name;
      el.desc.textContent = d.desc;
      el.price.textContent = d.price;
      ghost.textContent = d.word;
      info.classList.remove('is-out');
      ghost.classList.remove('is-out');
      slider.dispatchEvent(new CustomEvent('slidechange'));
    };
    clearTimeout(textTimer);
    if (shown === -1 || reduce) { apply(); return; }
    info.classList.add('is-out');
    ghost.classList.add('is-out');
    textTimer = setTimeout(apply, 220);
  }

  // Step one product; never run more than one product ahead of what is on screen.
  function step(dir) {
    const next = target + dir;
    if (Math.abs(next - Math.round(pos)) > 1 && raf) return;
    animateTo(next);
  }
  // Jump to a product by index along the shortest way round.
  function goTo(i) {
    let delta = mod(i - target);
    if (delta > N / 2) delta -= N;
    if (delta !== 0) animateTo(target + delta);
  }

  slider.querySelector('[data-next]').addEventListener('click', () => step(1));
  slider.querySelector('[data-prev]').addEventListener('click', () => step(-1));
  stage.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  });

  // Drag / swipe. Pointer events cover mouse, touch and pen.
  let drag = null;
  stage.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, startPos: pos, moved: false, lastX: e.clientX, lastT: e.timeStamp, v: 0 };
  });
  stage.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }   // let the page scroll
      drag.moved = true;
      cancelAnimationFrame(raf); raf = 0;
      drag.startPos = pos;
      stage.classList.add('is-dragging');
      try { stage.setPointerCapture(e.pointerId); } catch (_) { /* pointer already gone */ }
    }
    const dt = Math.max(e.timeStamp - drag.lastT, 1);
    const inst = (e.clientX - drag.lastX) / dt;                        // px per ms
    drag.v = dt > 50 ? inst : .8 * inst + .2 * drag.v;                 // smoothed, reset after a pause
    drag.lastX = e.clientX; drag.lastT = e.timeStamp;
    pos = drag.startPos - dx / geo.offset;
    pos = Math.max(drag.startPos - 1.15, Math.min(drag.startPos + 1.15, pos));
    render();
  });
  const endDrag = e => {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const d = drag; drag = null;
    stage.classList.remove('is-dragging');
    if (!d.moved) return;
    // Swallow only the click the browser fires for this same gesture
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 0);
    const base = Math.round(d.startPos);
    const moved = pos - d.startPos;                 // in products
    const releaseT = e ? e.timeStamp : performance.now();
    const v = releaseT - d.lastT > 80 ? 0 : d.v;    // a pause before letting go means no fling
    const flick = -v * 180 / geo.offset;            // projected extra from velocity
    const goal = moved + flick;
    const dir = goal > .22 ? 1 : goal < -.22 ? -1 : 0;
    // Re-base the target so it stays in step with pos, then settle exactly one step (or back).
    target = base; from = pos;
    animateTo(base + dir);
  };
  let suppressClick = false;
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('click', e => {
    if (suppressClick) { suppressClick = false; e.preventDefault(); return; }
    const s = e.target.closest('[data-slide]');
    if (s && s.dataset.role === 'neighbour') goTo(slides.indexOf(s));
  });

  let resizeRaf = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => { measure(); render(); });
  });

  measure();
  render();
  syncUI();
  /* ---------- Menu filter ---------- */
  const tabs = [...document.querySelectorAll('[data-tabs] button')];
  const rows = [...document.querySelectorAll('[data-menu-list] li')];
  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(x => x.setAttribute('aria-selected', String(x === t)));
    const f = t.dataset.filter;
    rows.forEach(r => r.classList.toggle('is-hidden', f !== 'all' && r.dataset.cat !== f));
    if (hasGsap() && !reduce) gsap.fromTo(rows.filter(r => !r.classList.contains('is-hidden')), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .45, stagger: .05, ease: 'power3.out' });
  }));

  /* ---------- Button label roll (markup for the CSS hover) ---------- */
  document.querySelectorAll('.btn').forEach(btn => {
    const node = [...btn.childNodes].find(n => n.nodeType === 3 && n.textContent.trim());
    if (!node) return;
    const label = node.textContent.trim();
    const roll = document.createElement('span');
    roll.className = 'btn__roll';
    const a = document.createElement('span'); a.textContent = label;
    const b = document.createElement('span'); b.textContent = label; b.setAttribute('aria-hidden', 'true');
    roll.append(a, b);
    btn.replaceChild(roll, node);
    if (!btn.hasAttribute('aria-label')) btn.setAttribute('aria-label', label);
  });

  /* ---------- GSAP: ScrollTrigger + SplitText ----------
     Full motion: split-text reveals, scrubbed words, parallax, hero hover depth, magnetic buttons.
     Reduced motion: no travel, no loops; content simply fades in and hovers stay gentle (CSS). */
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const startMotion = async () => {
    if (!hasGsap()) { document.documentElement.classList.remove('js-motion'); return; }
    const hasSplit = typeof window.SplitText !== 'undefined';
    gsap.registerPlugin(ScrollTrigger, ...(hasSplit ? [SplitText] : []));
    try { await document.fonts.ready; } catch (_) { /* fonts optional */ }

    if (reduce) { gentleMotion(); return; }
    if (!hasSplit) document.querySelectorAll('[data-split]').forEach(el => { el.style.visibility = 'visible'; });

    const ease = 'expo.out';
    const show = el => gsap.set(el, { visibility: 'visible' });

    /* ---- Hero: entrance ---- */
    const card = document.querySelector('[data-hero-card]');
    const media = document.querySelector('[data-hero-media]');
    const heroTitle = document.querySelector('[data-hero-title]');
    const titleLines = [...heroTitle.querySelectorAll('.line > span')];
    // Split each hero line into characters for the hover ripple (lines still reveal as a whole)
    const lineChars = hasSplit
      ? titleLines.map(l => SplitText.create(l, { type: 'words,chars', charsClass: 'char' }).chars)
      : titleLines.map(() => []);

    const tl = gsap.timeline({ defaults: { ease } });
    tl.from(media.querySelector('img'), { scale: 1.2, duration: 2.4 }, 0)
      .from('.nav', { y: -16, opacity: 0, duration: 1, clearProps: 'transform,opacity' }, .5)
      .to(titleLines, { y: 0, duration: 1.25, stagger: .11 }, .35)
      .from(lineChars.flat(), { yPercent: 40, opacity: 0, duration: .9, stagger: .012 }, .45)
      .fromTo('[data-hero-fade]', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 1, stagger: .08 }, .75)
      .from('[data-hero-pop]', { opacity: 0, y: 26, scale: .94, duration: 1.1 }, 1.1);

    // Stats count up once the hero has landed
    document.querySelectorAll('.hero__stats dt').forEach(dt => {
      const m = dt.textContent.match(/^(\d+)(.*)$/);
      if (!m) return;
      const end = +m[1], suffix = m[2], o = { v: 0 };
      tl.to(o, { v: end, duration: 1.6, ease: 'power3.out', onUpdate: () => { dt.textContent = Math.round(o.v) + suffix; } }, 1.1);
    });

    gsap.to('[data-float]', { y: -8, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 2.4 });

    /* ---- Hero: hover ---- */
    // Letters ripple up when the pointer crosses a headline line
    titleLines.forEach((line, i) => {
      line.addEventListener('mouseenter', () => {
        gsap.to(lineChars[i], { keyframes: [{ y: -14, duration: .28, ease: 'power2.out' }, { y: 0, duration: .55, ease: 'elastic.out(1, .45)' }], stagger: .022, overwrite: true });
      });
    });
    if (fine) {
      // Depth parallax: photo leans away from the cursor, copy and callout drift toward it
      const layers = [
        { el: media, x: -22, y: -14 },
        { el: document.querySelector('.hero__content'), x: 10, y: 6 },
        { el: document.querySelector('.hero__callout'), x: 26, y: 16 },
        { el: document.querySelector('.hero__stats'), x: 8, y: 4 },
      ].filter(l => l.el).map(l => ({ ...l, qx: gsap.quickTo(l.el, 'x', { duration: 1.1, ease: 'power3.out' }), qy: gsap.quickTo(l.el, 'y', { duration: 1.1, ease: 'power3.out' }) }));
      gsap.set(media, { scale: 1.04 });
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5;
        layers.forEach(l => { l.qx(nx * l.x); l.qy(ny * l.y); });
      });
      card.addEventListener('pointerleave', () => layers.forEach(l => { l.qx(0); l.qy(0); }));
    }

    /* ---- Hero: scroll ---- */
    gsap.to(media.querySelector('img'), { yPercent: 12, ease: 'none', scrollTrigger: { trigger: card, start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero__title', { yPercent: -18, opacity: .15, ease: 'none', scrollTrigger: { trigger: card, start: 'top top', end: 'bottom top', scrub: true } });

    /* ---- Magnetic buttons ---- */
    if (fine) {
      document.querySelectorAll('.btn, .round, .nav__burger').forEach(el => {
        const qx = gsap.quickTo(el, 'x', { duration: .6, ease: 'power3.out' });
        const qy = gsap.quickTo(el, 'y', { duration: .6, ease: 'power3.out' });
        el.addEventListener('pointermove', e => {
          const r = el.getBoundingClientRect();
          qx((e.clientX - r.left - r.width / 2) * .28);
          qy((e.clientY - r.top - r.height / 2) * .35);
        });
        el.addEventListener('pointerleave', () => { qx(0); qy(0); });
      });
    }

    /* ---- Text animations for every section ---- */
    document.querySelectorAll('[data-split]').forEach(el => {
      const kind = el.dataset.split;
      const st = { trigger: el, start: 'top 86%' };
      if (kind === 'chars') {
        const s = SplitText.create(el, { type: 'chars' }); show(el);
        gsap.from(s.chars, { opacity: 0, y: 10, duration: .7, stagger: .022, ease: 'power3.out', scrollTrigger: st });
      } else if (kind === 'lines') {
        const s = SplitText.create(el, { type: 'lines', mask: 'lines', autoSplit: true,
          onSplit: self => gsap.from(self.lines, { yPercent: 110, duration: 1.2, stagger: .1, ease, scrollTrigger: st }) });
        show(el);
      } else if (kind === 'fade-lines') {
        SplitText.create(el, { type: 'lines', autoSplit: true,
          onSplit: self => gsap.from(self.lines, { opacity: 0, y: 18, duration: 1, stagger: .08, ease: 'power3.out', scrollTrigger: st }) });
        show(el);
      } else if (kind === 'scrub') {
        // Words light up one by one as the statement scrolls through the viewport
        const s = SplitText.create(el, { type: 'words' }); show(el);
        gsap.fromTo(s.words, { opacity: .14 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 48%', scrub: true } });
      } else if (kind === 'giant') {
        const s = SplitText.create(el, { type: 'chars', mask: 'chars' }); show(el);
        gsap.from(s.chars, { yPercent: 100, stagger: .04, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom 85%', scrub: .6 } });
      }
    });

    // Blocks and list rows rise in small groups as they enter
    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 90%',
      onEnter: batch => {
        batch.forEach(el => el.classList.add('is-in'));
        gsap.to(batch, { opacity: 1, y: 0, duration: 1, stagger: .09, ease, overwrite: true });
      },
    });

    // Image wipes + gentle zoom-out
    gsap.utils.toArray('[data-reveal-img]').forEach(el => {
      gsap.to(el, { clipPath: 'inset(0 0 0% 0)', duration: 1.4, ease: 'expo.inOut', scrollTrigger: { trigger: el, start: 'top 85%' } });
      const img = el.querySelector('img');
      if (img) gsap.from(img, { scale: 1.15, duration: 1.8, ease, scrollTrigger: { trigger: el, start: 'top 85%' } });
    });
    // Parallax on tagged images
    gsap.utils.toArray('[data-parallax]').forEach(img => {
      const amt = parseFloat(img.dataset.parallax) || -5;
      gsap.fromTo(img, { yPercent: 0 }, { yPercent: amt, ease: 'none', scrollTrigger: { trigger: img.closest('section') || img, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    // Step numbers and principle numbers drift at a different speed from their text
    gsap.utils.toArray('.steps li span').forEach(n => {
      gsap.fromTo(n, { yPercent: 30 }, { yPercent: -30, ease: 'none', scrollTrigger: { trigger: n, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    /* ---- Slider ---- */
    gsap.from('.slider__stage', { y: 60, opacity: 0, duration: 1.3, ease, scrollTrigger: { trigger: '.slider', start: 'top 70%' } });
    gsap.from('.slider__controls', { y: 24, opacity: 0, duration: 1, ease, scrollTrigger: { trigger: '.slider__controls', start: 'top 95%' } });
    // Product name letters rise in on every change
    const nameEl = document.querySelector('[data-name]');
    let nameSplit = null;
    slider.addEventListener('slidechange', () => {
      // revert() puts back the text it first split, so keep the new name and write it again
      const name = nameEl.textContent;
      if (nameSplit) nameSplit.revert();
      nameEl.textContent = name;
      nameSplit = SplitText.create(nameEl, { type: 'chars', mask: 'chars' });
      gsap.from(nameSplit.chars, { yPercent: 110, duration: .7, stagger: .018, ease: 'expo.out' });
    });
    // "Drag" bubble follows the cursor over the stage
    if (fine) {
      const bubble = document.createElement('div');
      bubble.className = 'cursor-bubble';
      bubble.textContent = stage.dataset.cursor || 'Drag';
      bubble.setAttribute('aria-hidden', 'true');
      document.body.appendChild(bubble);
      const bx = gsap.quickTo(bubble, 'x', { duration: .45, ease: 'power3.out' });
      const by = gsap.quickTo(bubble, 'y', { duration: .45, ease: 'power3.out' });
      stage.addEventListener('pointerenter', e => { gsap.set(bubble, { x: e.clientX, y: e.clientY }); gsap.to(bubble, { scale: 1, opacity: 1, duration: .4, ease: 'back.out(1.7)' }); });
      stage.addEventListener('pointermove', e => { bx(e.clientX); by(e.clientY); });
      stage.addEventListener('pointerleave', () => gsap.to(bubble, { scale: 0, opacity: 0, duration: .3 }));
      stage.addEventListener('pointerdown', () => gsap.to(bubble, { scale: .8, duration: .2 }));
      stage.addEventListener('pointerup', () => gsap.to(bubble, { scale: 1, duration: .3, ease: 'back.out(2)' }));
    }

    /* ---- Marquee: endless loop that speeds up and flips with scroll velocity ---- */
    const track = document.querySelector('.marquee__track');
    const loop = gsap.to(track, { xPercent: -50, duration: 40, ease: 'none', repeat: -1 });
    let dir = 1;
    ScrollTrigger.create({
      trigger: '.marquee', start: 'top bottom', end: 'bottom top',
      onUpdate: self => {
        if (self.direction !== dir) dir = self.direction;
        const boost = 1 + Math.min(Math.abs(self.getVelocity()) / 300, 6);
        gsap.to(loop, { timeScale: dir * boost, duration: .2, overwrite: true,
          onComplete: () => gsap.to(loop, { timeScale: dir, duration: 1.2, overwrite: true }) });
      },
    });

    /* ---- CTA: background eases in as the section arrives ---- */
    gsap.fromTo('.cta__bg', { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'top top', scrub: true } });

    ScrollTrigger.refresh();
  };

  // Reduced motion: no movement, just soft fades so content still arrives gracefully
  function gentleMotion() {
    gsap.utils.toArray('[data-split], [data-reveal], [data-reveal-img], .slider__stage').forEach(el => {
      gsap.from(el, { opacity: 0, duration: .8, ease: 'power1.out', scrollTrigger: { trigger: el, start: 'top 92%' } });
    });
  }

  if (document.readyState === 'complete') startMotion();
  else window.addEventListener('load', startMotion, { once: true });
})();
