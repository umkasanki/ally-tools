/* AllyClicker's Scroll button, drawn. Over a link it middle-clicks: the link opens in a
   new tab. Over the page it drops the red anchor, and from then on every frame scrolls the
   page by the cursor's distance from the anchor (a small dead zone, then farther is
   faster), as AutoScrollEngine does — so the page never stalls or jumps. Holding still
   ends it where it is. With reduced motion one still frame of the scroll is shown. */
(() => {
  const stage = document.querySelector('.as-stage');
  if (!stage) return;
  const demo = stage.closest('.as-demo');
  const $ = s => stage.querySelector(s);
  const panel = $('.panel-wrap'), armed = $('.armed'), pointer = $('.pointer'), anchor = $('.anchor');
  const view = $('.as-view'), inner = $('.as-inner'), thumb = $('.as-bar i'), newTab = $('.as-new');
  const line = $('.as-line'), seg = line.querySelector('line'), chip = $('.as-chip');
  const hold = $('.as-hold'), ring = hold.querySelector('circle');
  const steps = [...demo.querySelectorAll('.as-steps li')], caption = demo.querySelector('.as-caption');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rest = 650, SCROLL = 4;           // dwell before an action; Scroll is the fifth button
  const RING = 113.1;                     // the hold ring's circumference

  // A long article to scroll through.
  const para = n => Array.from({ length: n }, (_, i) => `<p${i === n - 1 ? ' class="short"' : ''}></p>`).join('');
  // Links all the way down, so wherever the scroll stops one is in sight.
  const see = t => `<p class="link-line">More: <span class="as-link" data-next>${t}</span></p>`;
  const topics = ['Choosing a head mouse', 'Typing without hands', 'Dwell time, explained', 'Reading long pages',
    'A laptop on the go', 'Rest breaks that work', 'Settings worth a look', 'Small fixes, big help',
    'Questions from readers', 'Sounds and feedback', 'Two screens, one cursor', 'What comes next'];
  const article = () => `<h4>Field notes</h4>${para(3)}
    <p class="link-line">See also: <span class="as-link" data-tab>Head tracking on a Mac</span></p>${para(3)}` +
    topics.map((t, i) => `<h5>Part ${i + 1}</h5>${para(2)}${see(t)}${para(2)}${i % 4 === 1 ? '<div class="pic"></div>' : ''}`).join('');
  const page = t => `<h4>${t}</h4>${para(3)}<div class="pic"></div>${para(4)}<h5>First things</h5>${para(5)}${para(3)}`;
  const tabOn = $('.as-tab.on');
  let link;

  let run = 0, scrollY = 0, cursor = { x: 0, y: 0 }, anchorAt = null;

  const rel = el => { const s = stage.getBoundingClientRect(), r = el.getBoundingClientRect();
    return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height }; };
  const button = i => { const p = rel(panel); return { x: p.x + p.w / 2, y: p.y + p.h * (0.1 + 0.2 * i) }; };
  const arm = i => { armed.style.top = (1.5 + 20 * i) + '%'; armed.classList.add('on'); };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const maxScroll = () => Math.max(0, inner.offsetHeight - view.clientHeight);

  function place(pt) {
    cursor = pt;
    pointer.style.transform = `translate(${pt.x}px, ${pt.y}px)`;
    hold.style.left = pt.x + 'px'; hold.style.top = pt.y + 'px';
    chip.style.transform = `translate(${pt.x + 22}px, ${pt.y + 20}px)`;
    if (anchorAt) { seg.setAttribute('x2', pt.x); seg.setAttribute('y2', pt.y); }
  }
  function setScroll(y) {
    scrollY = Math.min(maxScroll(), Math.max(0, y));
    inner.style.transform = `translateY(${-scrollY}px)`;
    const vh = view.clientHeight, total = inner.offsetHeight, track = vh - 8;
    const h = Math.max(24, track * vh / total);
    thumb.style.height = h + 'px';
    thumb.style.top = (track - h) * (maxScroll() ? scrollY / maxScroll() : 0) + 'px';
  }
  function step(name, text) {
    steps.forEach(s => s.classList.toggle('on', s.dataset.step === name));
    caption.textContent = text;
  }

  // Eased motion that belongs to one run of the demo.
  const tween = (ms, fn, mine) => new Promise(done => {
    const t0 = performance.now();
    const tick = now => {
      if (mine !== run) return done(false);
      const k = Math.min(1, (now - t0) / ms); fn(k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
      k < 1 ? requestAnimationFrame(tick) : done(true); };
    requestAnimationFrame(tick);
  });
  const move = (to, ms, mine) => { const from = cursor;
    return tween(ms, e => place({ x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e }), mine); };
  // While scrolling the cursor snakes a little from side to side, as a head does: the
  // path bends one way and then the other, an S stretched along the way. Only the
  // distance below or above the anchor sets the speed, so the swing does not change it.
  const snake = (to, ms, mine, amp) => { const from = cursor, w = stage.clientWidth * amp;
    return tween(ms, e => place({ x: from.x + (to.x - from.x) * e + w * Math.sin(2 * Math.PI * e),
                                  y: from.y + (to.y - from.y) * e }), mine); };
  const sway = (ms, mine, amp) => snake(cursor, ms, mine, amp);       // in place: out to a side and back
  const ripple = pt => { const r = document.createElement('span'); r.className = 'ripple';
    r.style.left = pt.x + 'px'; r.style.top = pt.y + 'px'; stage.appendChild(r); setTimeout(() => r.remove(), 450); };

  // The scroll itself: each frame, speed from the distance to the anchor.
  // Distances are taken relative to the stage, so it reads the same at any size.
  const speed = dy => { const d = Math.abs(dy) / stage.clientHeight * 400, dead = 10;
    return d <= dead ? 0 : Math.sign(dy) * (d - dead) * 4.2; };      // page px per second
  function scrolling(mine) {
    let last = performance.now();
    const tick = now => {
      if (mine !== run || !anchorAt) return;
      const dt = Math.min(.1, (now - last) / 1000); last = now;
      const v = speed(cursor.y - anchorAt.y);
      setScroll(scrollY + v * dt);
      const a = Math.abs(v);
      chip.textContent = a < 1 ? 'not moving' : `${v > 0 ? '↓' : '↑'} ${a < 130 ? 'slow' : a < 330 ? 'faster' : 'fast'}`;
      chip.classList.add('on');
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function reset() {
    anchorAt = null;
    [armed, anchor, line, chip, hold].forEach(e => e.classList.remove('on'));
    newTab.classList.remove('in');
    inner.innerHTML = article(); inner.style.opacity = ''; tabOn.textContent = 'Field notes';
    link = inner.querySelector('[data-tab]');
    ring.style.transition = 'none'; ring.style.strokeDashoffset = RING;
    setScroll(0);
  }

  async function play(mine) {
    const live = () => mine === run;
    reset();
    const v = rel(view), s = stage.clientHeight;
    place({ x: v.x + v.w * .62, y: v.y + v.h * .86 });
    await sleep(700); if (!live()) return;

    // 1. Over a link: a middle click, the link opens in a new tab.
    step('link', 'Rest on Scroll, then on a link — it opens in a new tab, and you stay on the page.');
    if (!await move(button(SCROLL), 900, mine)) return;
    await sleep(rest); if (!live()) return;
    arm(SCROLL);
    const l = rel(link), onLink = { x: l.x + l.w * .4, y: l.y + l.h * .55 };
    if (!await move(onLink, 1000, mine)) return;
    link.classList.add('hover');
    await sleep(rest); if (!live()) return;
    ripple(onLink); newTab.classList.add('in');
    await sleep(250); arm(0);                            // Default to Left Click
    await sleep(1500); if (!live()) return;
    link.classList.remove('hover');

    // 2. Over the page: the anchor drops.
    step('drop', 'Rest on Scroll again, then on the text — a red anchor drops where you stopped.');
    if (!await move(button(SCROLL), 900, mine)) return;
    await sleep(rest); if (!live()) return;
    arm(SCROLL);
    const at = { x: v.x + v.w * .5, y: v.y + v.h * .42 };
    if (!await move(at, 1000, mine)) return;
    await sleep(rest); if (!live()) return;
    ripple(at);
    armed.classList.remove('on');                        // the scroll takes over: nothing is armed while it runs
    anchorAt = at;
    anchor.style.left = at.x + 'px'; anchor.style.top = at.y + 'px';
    seg.setAttribute('x1', at.x); seg.setAttribute('y1', at.y);
    place(at);
    anchor.classList.add('on'); line.classList.add('on');
    scrolling(mine);
    await sleep(900); if (!live()) return;

    // 3. A little below the anchor: slow. Farther: faster.
    step('speed', 'Snake a little below the anchor — the page scrolls slowly. Farther away — faster.');
    if (!await snake({ x: at.x + 6, y: at.y + s * .07 }, 900, mine, .03)) return;
    if (!await sway(1600, mine, -.045)) return;
    if (!await snake({ x: at.x + 10, y: at.y + s * .25 }, 1200, mine, .05)) return;
    if (!await sway(1100, mine, -.04)) return;

    // 4. Back toward it: slower. Past it: up.
    step('back', 'Back toward the anchor — slower. Past it — the page goes back up.');
    if (!await snake({ x: at.x + 4, y: at.y + s * .06 }, 1100, mine, .045)) return;
    if (!await sway(1000, mine, -.035)) return;
    if (!await snake({ x: at.x - 4, y: at.y - s * .1 }, 1000, mine, .04)) return;
    if (!await sway(1000, mine, -.035)) return;
    if (!await snake({ x: at.x + 2, y: at.y + s * .09 }, 1000, mine, .04)) return;
    if (!await sway(700, mine, -.03)) return;

    // 5. Hold still: the scroll ends where it is, nothing is clicked.
    step('stop', 'Hold still — the scroll stops right where you are. Left click is armed again, but nothing is clicked on the spot.');
    if (!await move({ x: at.x, y: at.y + s * .015 }, 900, mine)) return;   // back to rest, inside the dead zone
    hold.classList.add('on');
    ring.style.transition = 'none'; ring.style.strokeDashoffset = RING; ring.getBoundingClientRect();
    ring.style.transition = `stroke-dashoffset ${rest + 500}ms linear`; ring.style.strokeDashoffset = 0;
    await sleep(rest + 500); if (!live()) return;
    anchorAt = null;
    [anchor, line, chip, hold].forEach(e => e.classList.remove('on'));
    await sleep(250); arm(0);                            // Default to Left Click: armed again as the scroll ends
    await sleep(1400); if (!live()) return;

    // 6. A link in sight: rest on it — Left click opens the next page.
    const vv = rel(view), seen = [...inner.querySelectorAll('[data-next]')].map(a => ({ a, r: rel(a) }))
      .filter(({ r }) => r.y > vv.y + 8 && r.y + r.h < vv.y + vv.h - 8);
    const pick = seen.sort((p, q) => Math.abs(p.r.y - cursor.y) - Math.abs(q.r.y - cursor.y))[0];
    if (pick) {
      step('open', 'A link worth reading — rest on it, and Left click opens it.');
      const to = { x: pick.r.x + pick.r.w * .45, y: pick.r.y + pick.r.h * .55 };
      if (!await move(to, 1100, mine)) return;
      pick.a.classList.add('hover');
      await sleep(rest); if (!live()) return;
      ripple(to);
      await sleep(200); if (!live()) return;
      inner.style.opacity = '0';
      await sleep(220); if (!live()) return;
      inner.innerHTML = page(pick.a.textContent); tabOn.textContent = pick.a.textContent; setScroll(0);
      inner.style.opacity = '1';
      await sleep(250); arm(0);                          // Default to Left Click after the click
    }
    await sleep(3200); if (!live()) return;
    armed.classList.remove('on');
    await sleep(400); if (!live()) return;
    play(mine);
  }

  function still() {                                     // reduced motion: mid-scroll, still
    reset();
    const v = rel(view), s = stage.clientHeight, at = { x: v.x + v.w * .5, y: v.y + v.h * .34 };
    arm(SCROLL); newTab.classList.add('in');
    anchorAt = at; anchor.style.left = at.x + 'px'; anchor.style.top = at.y + 'px';
    seg.setAttribute('x1', at.x); seg.setAttribute('y1', at.y);
    place({ x: at.x + 10, y: at.y + s * .22 });
    setScroll(260);
    chip.textContent = '↓ faster';
    [anchor, line, chip].forEach(e => e.classList.add('on'));
    step('speed', 'The red anchor marks where the scroll started. The farther below it the cursor is, the faster the page scrolls.');
  }

  // Pause: one still frame of the scroll; Play starts it over.
  let paused = reduce, seen = false;
  const toggle = demo.querySelector('.anim-toggle');
  const label = () => { if (!toggle) return; toggle.querySelector('span').textContent = paused ? 'Play animation' : 'Pause animation';
    toggle.querySelector('path').setAttribute('d', paused ? 'M4 2l10 6-10 6z' : 'M4 2h3v12H4zM9 2h3v12H9z'); };
  const go = () => { run++; if (paused) still(); else if (seen) play(run); else reset(); };
  if (toggle) toggle.addEventListener('click', () => { paused = !paused; label(); go(); });
  label();
  addEventListener('resize', () => { if (paused) still(); });
  setScroll(0);
  // Play while on screen; start over from the beginning when it comes back.
  new IntersectionObserver(entries => { seen = entries.some(e => e.isIntersecting); go(); }, { threshold: .3 }).observe(stage);
})();
