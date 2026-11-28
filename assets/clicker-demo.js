/* AllyClicker demo. The cursor rests on a panel button — it turns red, armed — then
   on the target, and the action fires there with the app's red ripple. Then, as with
   Default to Left Click, the panel comes back to Left: the right-click scene uses
   that to pick a menu item without choosing Left again. Scenes play in turn until a
   tab is chosen; with reduced motion each scene's end is shown, still. */
(() => {
  const stage = document.querySelector('.stage');
  if (!stage) return;
  const tabs = [...document.querySelectorAll('.tabs [data-scene]')];
  const scenes = [...stage.querySelectorAll('.scene')];
  const panel = stage.querySelector('.panel-wrap');
  const armed = stage.querySelector('.armed');
  const pointer = stage.querySelector('.pointer');
  const anchor = stage.querySelector('.anchor');
  const caption = document.getElementById('scene-caption');
  const order = ['left', 'right', 'double', 'drag', 'scroll', 'brush'];
  const captions = {
    left:   'Rest on Left click, then on the button — it is pressed.',
    right:  'Rest on Right click, then on the file — its menu opens. The panel is back on Left by itself, so resting on Get Info opens it.',
    double: 'Rest on Double click, then on the folder — it opens.',
    drag:   'Rest on Drag, then on the file — it is picked up. Rest again where it goes — it is dropped.',
    scroll: 'Rest on Scroll, then on the page — move past the red dot and the page follows. Hold still to stop, then brush the panel and read in peace.',
    brush:  'Left click opens an article. Brush the panel and read in peace — rest anywhere, even on a link, nothing is clicked. At the link you want, rest on Left click, then on the link. Page after page.',
  };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rest = 650;                       // how long the cursor holds still before an action
  let auto = true, run = 0, paused = reduce, current = 'left';

  const rel = el => { const s = stage.getBoundingClientRect(), r = el.getBoundingClientRect();
    return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2, w: r.width, h: r.height }; };
  const buttonPoint = i => { const p = rel(panel); return { x: p.x, y: p.y - p.h / 2 + p.h * (0.1 + 0.2 * i) }; };
  const setPointer = pt => { pointer.style.transform = `translate(${pt.x}px, ${pt.y}px)`; };
  const arm = i => { armed.style.top = (1.5 + 20 * i) + '%'; armed.classList.add('on'); };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  // A motion belongs to the scene that started it: once another scene starts,
  // it stops where it is instead of moving the pointer alongside the new one.
  const tween = (ms, step) => new Promise(done => {
    const t0 = performance.now(), mine = run;
    const tick = now => {
      if (mine !== run) return done();
      const k = Math.min(1, (now - t0) / ms); step(k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
      k < 1 ? requestAnimationFrame(tick) : done(); };
    requestAnimationFrame(tick);
  });
  const move = (from, to, ms) => tween(ms, e => setPointer({ x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e }));
  const ripple = pt => { const r = document.createElement('span'); r.className = 'ripple';
    r.style.left = pt.x + 'px'; r.style.top = pt.y + 'px'; stage.appendChild(r); setTimeout(() => r.remove(), 450); };

  // A quick brush across the panel: in at one side, out at the other, no stop.
  async function brush(from, live) {
    const p = rel(panel);
    const a = { x: p.x + p.w * 2.2, y: p.y - p.h * .05 }, b = { x: p.x - p.w * 1.4, y: p.y + p.h * .12 };
    await move(from, a, 450); if (!live()) return null;
    await move(a, b, 260); armed.classList.remove('on');
    return b;
  }

  const turnTo = (scene, page) => scene.querySelectorAll('.page').forEach(p => p.classList.toggle('shown', p.dataset.page === page));

  function show(name) {
    tabs.forEach(t => t.setAttribute('aria-pressed', String(t.dataset.scene === name)));
    scenes.forEach(s => { s.classList.toggle('active', s.dataset.scene === name); s.classList.remove('fired', 'chosen'); });
    caption.textContent = captions[name];
    armed.classList.remove('on'); anchor.classList.remove('on');
    stage.querySelectorAll('.ripple, .menu li.hover, .page .lnk.hover, .calm.on').forEach(e =>
      e.classList.contains('ripple') ? e.remove() : e.classList.remove('hover', 'on'));
    const scene = scenes.find(s => s.dataset.scene === name);
    if (name === 'brush') turnTo(scene, 'list');
    const mover = scene.querySelector('.moving'); if (mover) { mover.style.transform = ''; mover.style.opacity = ''; }
    const inner = scene.querySelector('.article-inner'); if (inner) inner.style.transform = '';
    const dest = scene.querySelector('.dest'); if (dest) dest.classList.remove('hover');
    return scene;
  }

  async function play(name, id) {
    const live = () => id === run;
    const scene = show(name);
    const i = order.indexOf(name);
    const target = scene.querySelector('[data-target]');
    current = name;
    if (paused) {
      if (name === 'brush') { turnTo(scene, 'a1'); return; }
      scene.classList.add('fired'); if (name === 'right') scene.classList.add('chosen');
      arm(0); setPointer(rel(target)); pointer.classList.remove('hidden'); return;
    }
    const start = { x: stage.clientWidth * .55, y: stage.clientHeight * .85 };
    pointer.classList.add('hidden');                     // no jump across the stage: fade out, place, fade in
    await sleep(180); if (!live()) return;
    setPointer(start);
    pointer.classList.remove('hidden');
    await sleep(350); if (!live()) return;

    if (name === 'brush') {
      const at = (el, dx = -.2) => { const r = rel(el); return { x: r.x + r.w * dx, y: r.y }; };
      const page = n => scene.querySelector(`.page[data-page="${n}"]`);
      const calm = scene.querySelector('.calm');
      const sc = () => rel(scene);
      // Rest on a page's link — it opens the next page — and say where the cursor is.
      const go = async (from, pageName, nextName) => {
        const link = page(pageName).querySelector('[data-go]'), on = at(link);
        await move(from, on, 900); if (!live()) return null;
        link.classList.add('hover');
        await sleep(rest); if (!live()) return null;
        ripple(on); await sleep(200);
        link.classList.remove('hover'); turnTo(scene, nextName);
        return on;
      };
      // On a new page Left is armed again (Default to Left Click): brush it away, then read —
      // line by line down the page, resting even on a link: nothing is clicked.
      const read = async (from, pageName) => {
        await sleep(600); if (!live()) return null;
        let pt = await brush(from, live); if (!pt || !live()) return null;
        const lines = [...page(pageName).querySelectorAll('.line')].filter(l => !l.querySelector('.lnk'));
        const inline = page(pageName).querySelector('[data-inline]');
        const stops = [lines[0], lines[Math.floor(lines.length / 3)], inline, lines[lines.length - 1]];
        for (const stop of stops) {
          const to = stop === inline ? at(inline, .1) : at(stop, -.3 + Math.random() * .3);
          await move(pt, to, 800); if (!live()) return null;
          pt = to;
          if (stop === inline) {
            inline.classList.add('hover');
            const c = sc();
            calm.style.left = to.x - (c.x - c.w / 2) + 'px'; calm.style.top = to.y - (c.y - c.h / 2) + 'px';
            await sleep(rest); if (!live()) return null;
            calm.classList.add('on');
            await sleep(1300); if (!live()) return null;
            calm.classList.remove('on'); inline.classList.remove('hover');
          } else {
            await sleep(450); if (!live()) return null;
          }
        }
        return pt;
      };
      // Ready for the next link: rest on Left click.
      const armLeft = async from => {
        const left = buttonPoint(0);
        await move(from, left, 800); if (!live()) return null;
        await sleep(rest); if (!live()) return null;
        arm(0);
        return left;
      };

      arm(0);                                             // Left is armed: the list's link opens
      let pt = await go(start, 'list', 'a1'); if (!pt) return;
      for (const [here, next] of [['a1', 'a2'], ['a2', 'a3']]) {
        pt = await read(pt, here); if (!pt) return;
        pt = await armLeft(pt); if (!pt) return;
        pt = await go(pt, here, next); if (!pt) return;
      }
      await sleep(2200); if (!live()) return;
      if (auto) play(order[0], id);
      return;
    }
    const btn = buttonPoint(i);
    await move(start, btn, 700); if (!live()) return;
    await sleep(rest); if (!live()) return;
    arm(i);
    const t = rel(target); const aim = name === 'scroll' ? { x: t.x, y: t.y - t.h * .1 } : { x: t.x, y: t.y };
    await move(btn, aim, 900); if (!live()) return;
    await sleep(rest); if (!live()) return;

    if (name === 'drag') {
      ripple(aim);                                     // pressed: the file is picked up
      const mover = scene.querySelector('.moving'), dest = rel(scene.querySelector('[data-dest]'));
      const dx = dest.x - aim.x, dy = dest.y - aim.y;
      await tween(1100, e => { setPointer({ x: aim.x + dx * e, y: aim.y + dy * e }); mover.style.transform = `translate(${dx * e}px, ${dy * e}px) scale(.92)`; });
      if (!live()) return;
      scene.querySelector('.dest').classList.add('hover');
      await sleep(rest); if (!live()) return;
      ripple({ x: dest.x, y: dest.y });                // released: dropped in the folder
      mover.style.transition = 'transform .25s, opacity .25s';
      mover.style.transform = `translate(${dx}px, ${dy}px) scale(.2)`; mover.style.opacity = '0';
      await sleep(300); mover.style.transition = '';
    } else if (name === 'scroll') {
      anchor.style.left = aim.x + 'px'; anchor.style.top = aim.y + 'px'; anchor.classList.add('on');
      const inner = scene.querySelector('.article-inner'), far = { x: aim.x, y: aim.y + stage.clientHeight * .18 };
      await move(aim, far, 600); if (!live()) return;
      await tween(1800, e => { inner.style.transform = `translateY(${-e * 180}px)`; });
      if (!live()) return;
      await sleep(rest); anchor.classList.remove('on');
      arm(0);                                             // Default to Left Click after the scroll…
      await sleep(500); if (!live()) return;
      const out = await brush(far, live); if (!out || !live()) return;   // …brushed away, to read in peace
      await sleep(1400); if (!live()) return;
      if (auto) play(order[(i + 1) % order.length], id);
      return;
    } else {
      ripple(aim);
      scene.classList.add('fired');
    }
    // Default to Left Click: once an action has fired, Left is armed again.
    await sleep(250); if (!live()) return;
    arm(0);

    if (name === 'right') {
      const item = scene.querySelector('[data-item]');
      await sleep(400); if (!live()) return;
      const it = rel(item);
      const to = { x: it.x - it.w * .25, y: it.y };
      await move(aim, to, 700); if (!live()) return;
      item.classList.add('hover');
      await sleep(rest); if (!live()) return;
      ripple(to);
      scene.classList.add('chosen');
    }
    await sleep(1700); if (!live()) return;
    if (auto) play(order[(i + 1) % order.length], id);
  }

  tabs.forEach(t => t.addEventListener('click', () => { auto = false; run++; play(t.dataset.scene, run); }));
  // Pause: the scene stops on its last frame; Play goes on from it, scene after scene.
  const toggle = document.querySelector('.anim-toggle[data-anim="clicker"]');
  const label = () => { if (!toggle) return; toggle.querySelector('span').textContent = paused ? 'Play animation' : 'Pause animation';
    toggle.querySelector('path').setAttribute('d', paused ? 'M4 2l10 6-10 6z' : 'M4 2h3v12H4zM9 2h3v12H9z'); };
  if (toggle) toggle.addEventListener('click', () => { paused = !paused; run++; if (!paused) auto = true; play(current, run); label(); });
  label();
  // Start when the demo comes into view; play the scenes in turn until a tab is chosen.
  new IntersectionObserver((entries, obs) => {
    if (!entries.some(e => e.isIntersecting)) return;
    obs.disconnect();
    if (auto && !paused) { run++; play('left', run); }                 // not over a scene already chosen
  }, { threshold: .35 }).observe(stage);
  show('left');
})();
