/* Le monde des vrais animaux : 15 jeux avec de vraies photos. Tout se joue à l'oreille, sans lire.
   World.open(racine, hôte, jeu?) — hôte : { say(texte, langue), sfx(nom), done(étoiles), exit(), mic?, img(chemin) } */
'use strict';
const World = (() => {
  const wait = ms => new Promise(r => setTimeout(r, ms)), rnd = (a, b) => a + Math.random() * (b - a), one = a => a[Math.floor(Math.random() * a.length)];
  const mixA = a => { a = a.slice(); for (let i = a.length; i-- > 1;) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const el = (c, p, tag = 'div') => { const e = document.createElement(tag); e.className = c; if (p) p.append(e); return e; };
  const NAMES = Object.keys(WORLD_ANIMALS), of = p => NAMES.filter(n => WORLD_ANIMALS[n].place === p), an = n => (/^[aeiou]/.test(n) ? 'an ' : 'a ') + n;
  const FOOD = { rabbit: ['carrot', '1f955'], monkey: ['banana', '1f34c'], bear: ['fish', '1f41f'], horse: ['apple', '1f34e'], chicken: ['corn', '1f33d'], lion: ['meat', '1f969'], cat: ['milk', '1f95b'], elephant: ['watermelon', '1f349'] };
  const PRAISE_W = ['Great job!', 'Well done!', 'Super!', 'Fantastic!', 'Amazing!'], NUM = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  let root, H, run = 0, S, top, pips, rep, current;

  /* ---------- outils communs ---------- */
  const tall = n => WORLD_ANIMALS[n].k * WORLD_ANIMALS[n].h / WORLD_ANIMALS[n].w; // les grands derrière, les petits devant
  const src = n => H.img(`world/${n}.webp`);
  const alive = id => { if (id !== run) throw 0; };
  function animal(n, p, o = {}) { // photo + ombre portée au sol
    const A = WORLD_ANIMALS[n], b = el('wa ' + (o.cls || ''), p, 'button'); b.dataset.n = n; b.setAttribute('aria-label', n); b.style.setProperty('--d', -rnd(0, 4) + 's');
    if (o.ground) { const s = el('wsh', b, 'img'); s.src = src(n); s.alt = ''; el('wct', b); }
    const i = el('wi', b, 'img'); i.src = src(n); i.alt = ''; i.draggable = false; b.style.aspectRatio = A.w + '/' + A.h; if (o.flip) { b.classList.add('flip'); b.flip = true; } return b;
  }
  const SLOT = [[25, 57, .4], [75, 58, .4], [24, 73, .43], [76, 75, .43], [50, 90, .42]];
  const unit = () => Math.min(root.clientWidth, root.clientHeight * .62);
  function place(b, x, y, s) { const A = WORLD_ANIMALS[b.dataset.n], w = unit() * s * A.k; b.style.width = w + 'px'; b.style.left = root.clientWidth / 2 + (x - 50) / 100 * Math.min(root.clientWidth, root.clientHeight * .75) - w / 2 + 'px'; b.style.top = y / 100 * root.clientHeight - w * A.h / A.w + 'px'; b.style.zIndex = Math.round(y); return b; }
  function solid(b, x, y) { const r = b.getBoundingClientRect(), A = WORLD_ANIMALS[b.dataset.n]; let u = (x - r.left) / r.width, v = (y - r.top) / r.height; if (b.flip) u = 1 - u; if (u < 0 || v < 0 || u >= 1 || v >= 1) return false; const k = Math.floor(v * 24) * 24 + Math.floor(u * 24); return A.m[k] === '1'; }
  function pickAt(list, x, y) { const l = list.filter(b => b.isConnected && !b.classList.contains('off')).sort((a, b) => b.style.zIndex - a.style.zIndex), h = l.find(b => solid(b, x, y)); if (h) return h; let best = null, d = unit() * .16; for (const b of l) { const r = b.getBoundingClientRect(), q = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y) - Math.min(r.width, r.height) / 2; if (q < d) { d = q; best = b; } } return best; }
  function bg(name, blur) { const i = el('wbg' + (blur ? ' blur' : ''), S, 'img'); i.src = H.img(`world/bg_${name}.webp`); i.alt = ''; return i; }
  function hearts(x, y, n = 10) { for (let i = 0; i < n; i++) { const e = el('whe', root, 'img'); e.alt = ''; e.src = H.img('emoji/' + one(['2b50', '1f49b', '1f49a', '1f31f']) + '.webp'); e.style.cssText = `left:${x}px;top:${y}px;--x:${rnd(-120, 120)}px;--y:${rnd(-190, -60)}px;--r:${rnd(-90, 90)}deg`; setTimeout(() => e.remove(), 1300); } }
  const centre = b => { const r = b.getBoundingClientRect(), q = root.getBoundingClientRect(); return [r.left - q.left + r.width / 2, r.top - q.top + r.height / 2]; };
  async function yes(b, n, quiet) { H.sfx('good'); if (b) { b.classList.add('jump'); hearts(...centre(b)); setTimeout(() => b.classList.remove('jump'), 900); } await wait(350); if (n) await H.say(`It's ${an(n)}!`); if (!quiet) await H.say(one(PRAISE_W)); }
  async function no(b) { H.sfx('bad'); if (b) { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); } }
  function ask(fn) { rep.hidden = false; rep.onclick = async () => { rep.classList.add('on'); await fn(); rep.classList.remove('on'); }; return rep.onclick(); }
  const step = i => pips.children[i] && pips.children[i].classList.add('on');
  function setPips(n) { pips.replaceChildren(...Array.from({ length: n }, () => document.createElement('i'))); }
  const clear = () => { S.replaceChildren(); S.onpointerdown = S.onpointermove = S.onpointerup = S.onpointercancel = null; };
  // glisser-déposer : renvoie l'élément en place si drop(x, y) refuse
  function drag(b, drop) { b.style.touchAction = 'none'; b.addEventListener('pointerdown', e => { if (b.classList.contains('fixed')) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { } const x0 = e.clientX, y0 = e.clientY; b.classList.add('drag'); const mv = q => b.style.translate = `${q.clientX - x0}px ${q.clientY - y0}px`; const up = q => { b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', up); b.removeEventListener('pointercancel', up); b.classList.remove('drag'); if (q.type === 'pointercancel' || !drop(q.clientX, q.clientY, b)) b.style.translate = ''; }; b.addEventListener('pointermove', mv); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); }); }
  const inside = (e, x, y, m = 20) => { const r = e.getBoundingClientRect(); return x > r.left - m && x < r.right + m && y > r.top - m && y < r.bottom + m; };
  function cards(list, on, cls = '') { const g = el('wcards n' + list.length + ' ' + cls, S); list.forEach(n => { const c = el('wcard2', g, 'button'); c.dataset.n = n; c.setAttribute('aria-label', n); const i = el('', c, 'img'); i.src = src(n); i.alt = ''; c.onclick = () => on(n, c); }); return g; }

  /* ---------- les jeux ---------- */
  const G = {
    /* 1. trouver l'animal dans le paysage */
    async find(id, sc) {
      sc = sc || one(['farm', 'safari']); const set = mixA(of(sc)).slice(0, 5); bg(sc); setPips(5);
      const L = set.slice().sort((a, b) => tall(b) - tall(a)).map((n, i) => place(animal(n, S, { ground: 1, flip: Math.random() < .5 }), ...SLOT[i]));
      let go, target, miss, busy = true; S.onpointerdown = async e => { if (busy) return; const b = pickAt(L, e.clientX, e.clientY); if (!b) return; if (b.dataset.n === target) { busy = true; L.forEach(x => x.classList.remove('hint')); await yes(b, target); go(); } else { no(b); if (++miss >= 2) L.find(x => x.dataset.n === target).classList.add('hint'); await wait(350); await H.say(`It's ${an(b.dataset.n)}.`); if (id === run && !busy) rep.onclick(); } };
      const T = mixA(set); for (let i = 0; i < 5; i++) { target = T[i]; miss = 0; busy = false; G._t = target; ask(() => H.say(`Where is the ${target}?`)); await new Promise(r => go = r); alive(id); step(i); }
    },
    /* 2. safari photo : on tourne la tête dans le panorama et on photographie */
    async photo(id) {
      const pano = el('wpano', S), img = el('', pano, 'img'); img.src = H.img('world/pano_safari.webp'); img.alt = ''; setPips(5);
      const h = root.clientHeight, w = h * 5400 / 1300, set = mixA(of('safari')).slice(0, 6); pano.style.width = w + 'px'; const L = set.map((n, i) => { const b = animal(n, pano, { ground: 1, flip: Math.random() < .5 }), A = WORLD_ANIMALS[n], bw = unit() * .5 * A.k; b.style.width = bw + 'px'; b.style.left = w * (.08 + i * .155) + rnd(-20, 20) + 'px'; b.style.top = h * rnd(.68, .8) - bw * A.h / A.w + 'px'; return b; });
      const view = el('wview', S); let x = -w * .3, x0, sx, go, target, busy; const set0 = v => { x = Math.max(root.clientWidth - w, Math.min(0, v)); pano.style.transform = `translateX(${x}px)`; }; set0(x); G._pan = set0; G._L = L;
      S.onpointerdown = e => { if (e.target.closest('.wshut')) return; sx = e.clientX; x0 = x; }; S.onpointermove = e => { if (sx != null) set0(x0 + (e.clientX - sx) * 1.5); }; S.onpointerup = S.onpointercancel = () => sx = null;
      const sh = el('wshut', S, 'button'); sh.setAttribute('aria-label', 'Prendre la photo'); const hand = el('whand', S, 'img'); hand.src = H.img('emoji/1f449.webp'); hand.alt = ''; setTimeout(() => hand.remove(), 4200);
      sh.onclick = async () => { if (busy) return; busy = true; H.sfx('pop'); const f = el('wflash', S); setTimeout(() => f.remove(), 400); const v = view.getBoundingClientRect(), cx = v.left + v.width / 2; const b = L.map(q => [Math.abs(centre(q)[0] - cx), q]).filter(q => q[0] < v.width * .55).sort((a, q) => a[0] - q[0])[0]; if (!b) { busy = false; return; } const n = b[1].dataset.n, P = el('wpol' + (n === target ? '' : ' bad'), S), pi = el('', P, 'img'); pi.src = src(n); pi.alt = ''; if (n === target) { await yes(P, n); P.remove(); go(); } else { no(P); await H.say(`It's ${an(n)}.`); P.remove(); busy = false; rep.onclick(); } };
      const T = mixA(set); for (let i = 0; i < 5; i++) { target = G._t = T[i]; busy = false; ask(() => H.say(`Find the ${target}!`)); await new Promise(r => go = r); alive(id); step(i); }
    },
    /* 3. remettre chaque animal sur son ombre */
    async shadow(id) {
      bg('forest', 1); setPips(3);
      for (let r = 0; r < 3; r++) {
        const set = mixA(NAMES).slice(0, 3), up = el('wrow holes', S), dn = el('wrow tray', S); let left = 3, go; const hs = mixA(set).map(n => { const c = el('whole', up); c.dataset.n = n; const i = el('', c, 'img'); i.src = src(n); i.alt = ''; return c; });
        mixA(set).forEach(n => { const c = el('wpiece', dn); c.dataset.n = n; const i = el('', c, 'img'); i.src = src(n); i.alt = ''; c.addEventListener('pointerdown', () => H.say(n)); drag(c, (x, y) => { const t = hs.find(q => inside(q, x, y)); if (!t) return false; if (t.dataset.n !== n) { no(t); return false; } t.classList.add('full'); c.remove(); H.sfx('good'); hearts(...centre(t), 5); H.say(`It's ${an(n)}!`); if (!--left) setTimeout(() => go(), 1500); return true; }); });
        rep.hidden = true; await new Promise(q => go = q); alive(id); step(r); await H.say(one(PRAISE_W)); alive(id); up.remove(); dn.remove();
      }
    },
    /* 4. puzzle photo */
    async puzzle(id) {
      bg('farm', 1); setPips(3); const set = mixA(NAMES).slice(0, 3);
      for (let r = 0; r < 3; r++) {
        const n = set[r], A = WORLD_ANIMALS[n], C = r ? 3 : 2, R = r ? (r > 1 ? 3 : 2) : 2, z = Math.min(root.clientWidth * .86, root.clientHeight * .4), bd = el('wboard', S), sc = A.place; bd.style.cssText = `width:${z}px;height:${z}px`; const gh = el('wghost', bd, 'img'); gh.src = src(n); gh.alt = ''; const tr = el('wptray', S); let left = C * R, go;
        const iw = z * .92 * Math.min(1, A.w / A.h), ih = iw * A.h / A.w; gh.style.cssText = `width:${iw}px;height:${ih}px;left:${(z - iw) / 2}px;top:${(z - ih) / 2}px`;
        mixA([...Array(C * R).keys()]).forEach(k => { const cx = k % C, cy = Math.floor(k / C), w = z / C, h = z / R, p = el('wpz', tr); p.dataset.k = k; p.style.cssText = `width:${w}px;height:${h}px`; const inn = el('wpzi', p), b = el('', inn, 'img'), a = el('', inn, 'img'); b.src = H.img(`world/bg_${sc}.webp`); a.src = src(n); a.alt = b.alt = ''; b.style.cssText = `width:${z}px;height:${z}px;object-fit:cover;object-position:50% 72%;left:${-cx * w}px;top:${-cy * h}px`; a.style.cssText = `width:${iw}px;height:${ih}px;left:${(z - iw) / 2 - cx * w}px;top:${(z - ih) / 2 - cy * h}px`;
          drag(p, (x, y) => { const q = bd.getBoundingClientRect(), gx = Math.floor((x - q.left) / w), gy = Math.floor((y - q.top) / h); if (gx !== cx || gy !== cy) { if (inside(bd, x, y, 0)) H.sfx('bad'); return false; } p.classList.add('fixed'); p.style.translate = ''; bd.append(p); p.style.left = cx * w + 'px'; p.style.top = cy * h + 'px'; H.sfx('pop'); if (!--left) go(); return true; }); });
        G._bd = bd; ask(() => H.say(n)); await new Promise(q => go = q); alive(id); bd.classList.add('done'); await yes(bd, n); alive(id); step(r); bd.remove(); tr.remove();
      }
    },
    /* 5. la nuit, à la lampe torche */
    async torch(id) {
      setPips(4);
      for (let r = 0; r < 4; r++) {
        clear(); const sc = r % 2 ? 'safari' : 'farm', set = mixA(of(sc)).slice(0, 4), t = set[0]; bg(sc); const L = mixA(set).map((n, i) => place(animal(n, S, { ground: 1, flip: Math.random() < .5 }), ...[[24, 60, .38], [76, 62, .38], [26, 82, .4], [74, 84, .4]][i])); const dk = el('wdark', S); const mv = e => { const q = root.getBoundingClientRect(); dk.style.setProperty('--x', e.clientX - q.left + 'px'); dk.style.setProperty('--y', e.clientY - q.top + 'px'); }; dk.style.setProperty('--x', '50%'); dk.style.setProperty('--y', '40%');
        let go, down, moved, busy = false; G._t = t; G._L = L; S.onpointerdown = e => { down = [e.clientX, e.clientY]; moved = 0; mv(e); }; S.onpointermove = e => { if (down) { moved = Math.max(moved, Math.hypot(e.clientX - down[0], e.clientY - down[1])); mv(e); } }; S.onpointercancel = () => down = null;
        S.onpointerup = async e => { down = null; if (busy || moved > 16) return; const b = pickAt(L, e.clientX, e.clientY); if (!b) return; if (b.dataset.n === t) { busy = true; dk.classList.add('day'); await yes(b, t); go(); } else { no(b); await H.say(`It's ${an(b.dataset.n)}.`); if (!busy && id === run) rep.onclick(); } };
        ask(() => H.say(`Where is the ${t}?`)); await new Promise(q => go = q); alive(id); step(r);
      }
    },
    /* 6. donner à manger */
    async feed(id) {
      setPips(5); const T = mixA(Object.keys(FOOD)).slice(0, 5);
      for (let r = 0; r < 5; r++) {
        clear(); const n = T[r], [f, k] = FOOD[n]; bg(WORLD_ANIMALS[n].place === 'farm' ? 'farm' : 'safari'); const b = animal(n, S, { ground: 1 }), A = WORLD_ANIMALS[n]; place(b, 50, 68, Math.min(.78 / A.k, .62 * A.w / A.h / A.k)); const th = el('wthink', S), ti = el('', th, 'img'); ti.src = H.img(`emoji/${k}.webp`); ti.alt = ''; const tr = el('wfood', S); let go; G._t = k; G._b = b;
        mixA([k, ...mixA(Object.keys(FOOD).filter(q => q !== n)).slice(0, 2).map(q => FOOD[q][1])]).forEach(q => { const c = el('wfd', tr), i = el('', c, 'img'); i.src = H.img(`emoji/${q}.webp`); i.alt = ''; c.dataset.n = q; const w = Object.values(FOOD).find(z => z[1] === q)[0]; c.addEventListener('pointerdown', () => H.say(w)); drag(c, (x, y) => { if (!inside(b, x, y)) return false; if (q !== k) { no(b); H.say('No, thank you!'); return false; } c.classList.add('eaten'); th.remove(); H.sfx('pop'); go(); return true; }); });
        if (r > 1) setTimeout(() => th.classList.add('bye'), 2600); // on aide au début, puis il faut écouter
        ask(() => H.say(`The ${n} wants ${{ carrot: 'a carrot', banana: 'a banana', fish: 'a fish', apple: 'an apple' }[f] || 'some ' + f}.`)); await new Promise(q => go = q); alive(id); b.classList.add('munch'); await yes(b, null, 1); await H.say('Yummy! Thank you!'); alive(id); step(r);
      }
    },
    /* 7. trier : la ferme ou la savane */
    async sort(id) {
      setPips(6); const box = el('wsort', S), z = ['farm', 'safari'].map(p => { const d = el('whome', box); d.dataset.p = p; const i = el('', d, 'img'); i.src = H.img(`world/bg_${p}.webp`); i.alt = ''; el('wherd', d); return d; }); const T = mixA([...mixA(of('farm')).slice(0, 3), ...mixA(of('safari')).slice(0, 3)]); rep.hidden = true;
      for (let r = 0; r < 6; r++) { const n = T[r], c = el('wpiece big', S); let go; const i = el('', c, 'img'); i.src = src(n); i.alt = ''; G._t = WORLD_ANIMALS[n].place; ask(() => H.say(`Where does the ${n} live?`)); drag(c, (x, y) => { const t = z.find(q => inside(q, x, y, 0)); if (!t) return false; if (t.dataset.p !== WORLD_ANIMALS[n].place) { no(t); return false; } const m = el('', t.querySelector('.wherd'), 'img'); m.src = src(n); m.alt = ''; c.remove(); hearts(...centre(m), 6); go(); return true; }); await new Promise(q => go = q); alive(id); H.sfx('good'); await H.say(WORLD_ANIMALS[n].place === 'farm' ? 'On the farm!' : 'In the wild!'); alive(id); step(r); }
      await H.say(one(PRAISE_W));
    },
    /* 8. paires */
    async pairs(id) {
      bg('forest', 1); setPips(6); rep.hidden = true; const g = el('wmem', S), set = mixA(NAMES).slice(0, 6); let open = [], lock, found = 0, go; mixA([...set, ...set]).forEach(n => { const c = el('wmc', g, 'button'); c.dataset.n = n; c.setAttribute('aria-label', 'carte'); const f = el('wmf', c), i = el('', f, 'img'); i.src = src(n); i.alt = ''; const bk = el('wmb', c), p = el('', bk, 'img'); p.src = H.img('emoji/1f43e.webp'); p.alt = '';
        c.onclick = async () => { if (lock || c.classList.contains('up')) return; c.classList.add('up'); H.sfx('pop'); H.say(n); open.push(c); if (open.length < 2) return; lock = true; await wait(900); const [a, b] = open; open = []; if (a.dataset.n === b.dataset.n) { a.classList.add('ok'); b.classList.add('ok'); H.sfx('good'); hearts(...centre(b), 5); step(found++); if (found === 6) go(); } else { a.classList.remove('up'); b.classList.remove('up'); } lock = false; }; });
      await new Promise(q => go = q); alive(id); await H.say(one(PRAISE_W));
    },
    /* 9. compter le troupeau */
    async count(id) {
      setPips(4); let last = 0;
      for (let r = 0; r < 4; r++) {
        clear(); let k; do k = 2 + Math.floor(rnd(0, 2 + r * 1.7)); while (k === last); last = k; const n = one(['sheep', 'cow', 'zebra', 'elephant', 'chicken', 'horse', 'pig']), sc = WORLD_ANIMALS[n].place; bg(sc); const P = mixA([[22, 52], [52, 50], [80, 53], [30, 63], [68, 65], [24, 76], [55, 77], [82, 77]]).slice(0, k).sort((a, b) => a[1] - b[1]), L = P.map(([x, y]) => place(animal(n, S, { ground: 1, flip: Math.random() < .5 }), x + rnd(-2, 2), y, .25)); let c = 0, go; G._L = L;
        const pl = n === 'sheep' ? 'sheep' : n + 's'; ask(() => H.say(`How many ${pl}?`));
        S.onpointerdown = async e => { const b = pickAt(L, e.clientX, e.clientY); if (!b || c >= k) return; b.classList.add('off'); const t = el('wnum', S); t.textContent = ++c; const [x, y] = centre(b); t.style.left = x + 'px'; t.style.top = y + 'px'; H.sfx('pop'); const m = c; await H.say(NUM[m]); if (m === k) go(); };
        await new Promise(q => go = q); alive(id); await wait(300); await H.say(`${NUM[k]} ${pl}!`.replace(/^./, q => q.toUpperCase())); await yes(L[0], null); alive(id); step(r);
      }
    },
    /* 10. zoom mystère : quel animal se cache ? */
    async zoom(id) {
      setPips(5); const T = mixA(NAMES).slice(0, 5);
      for (let r = 0; r < 5; r++) {
        clear(); bg('forest', 1); const n = T[r], A = WORLD_ANIMALS[n], w = el('wzoom', S), i = el('', w, 'img'); i.src = src(n); i.alt = ''; i.style.transformOrigin = `${A.cx}% ${A.cy}%`; i.style.transform = 'scale(5.5)'; let go, busy, z = 5.5; G._t = n; const others = mixA(NAMES.filter(q => q !== n)).slice(0, 2); cards(mixA([n, ...others]), async (q, c) => { if (busy) return; if (q === n) { busy = true; i.style.transform = 'scale(1)'; await wait(500); await yes(c, n); go(); } else { no(c); z = Math.max(1.6, z * .55); i.style.transform = `scale(${z})`; H.say(q); } });
        ask(() => H.say('What animal is it?')); await new Promise(q => go = q); alive(id); step(r);
      }
    },
    /* 11. attraper l'animal qui court */
    async run(id) {
      bg('safari'); setPips(6); let i = 0, go, t, timer; const all = NAMES.filter(n => n !== 'frog'), field = el('wfield', S); const next = () => { t = G._t = one(all.filter(n => n !== t)); ask(() => H.say(`Catch the ${t}!`)); }; next(); let k = 0;
      const spawn = () => { if (id !== run) return clearInterval(timer); if (field.children.length > 3) return; const n = k++ % 2 ? t : one(all), A = WORLD_ANIMALS[n], dir = Math.random() < .5 ? 1 : -1, b = animal(n, field, { ground: 1, flip: A.f !== dir }), y = one([58, 72, 86]), w = unit() * .4 * A.k; b.style.width = w + 'px'; b.style.top = y / 100 * root.clientHeight - w * A.h / A.w + 'px'; b.style.zIndex = y; const W = root.clientWidth, an2 = b.animate([{ left: (dir > 0 ? -w : W) + 'px' }, { left: (dir > 0 ? W : -w) + 'px' }], { duration: 6500 + rnd(0, 1500), fill: 'both' }); b.classList.add('gallop'); an2.onfinish = () => b.remove(); b.an2 = an2; };
      spawn(); timer = setInterval(spawn, 1300); S.onpointerdown = async e => { const b = pickAt([...field.children], e.clientX, e.clientY); if (!b) return; if (b.dataset.n !== t) { no(b); H.say(b.dataset.n); return; } b.an2.pause(); b.classList.add('off', 'caught'); hearts(...centre(b)); H.sfx('good'); setTimeout(() => b.remove(), 700); step(i++); if (i === 6) { clearInterval(timer); go(); } else { await H.say(one(PRAISE_W)); if (id === run) next(); } };
      await new Promise(q => go = q); alive(id); await H.say(one(PRAISE_W));
    },
    /* 12. gratter pour découvrir */
    async scratch(id) {
      setPips(4); const T = mixA(NAMES).slice(0, 4);
      for (let r = 0; r < 4; r++) {
        clear(); const n = T[r], sc = WORLD_ANIMALS[n].place; bg('forest', 1); const w = el('wscr', S), b = el('', w, 'img'), a = el('an', w, 'img'); b.src = H.img(`world/bg_${sc}.webp`); a.src = src(n); a.alt = b.alt = ''; const z = w.clientWidth, c = el('', w, 'canvas'); c.width = c.height = z; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, z, z); gr.addColorStop(0, '#dfe5ee'); gr.addColorStop(.5, '#a9b3c4'); gr.addColorStop(1, '#eef2f8'); x.fillStyle = gr; x.fillRect(0, 0, z, z); for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(255,255,255,${rnd(0, .5)})`; x.fillRect(rnd(0, z), rnd(0, z), 2, 2); } x.globalCompositeOperation = 'destination-out'; x.lineCap = 'round'; x.lineWidth = z * .19; const seen = new Set(); let p = null, go, open; G._t = n; G._c = c;
        const ln = e => { const q = c.getBoundingClientRect(), u = [(e.clientX - q.left) * z / q.width, (e.clientY - q.top) * z / q.height]; x.beginPath(); x.moveTo(...(p || u)); x.lineTo(...u); x.stroke(); p = u; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const gx = Math.floor(u[0] / z * 10) + i, gy = Math.floor(u[1] / z * 10) + j; if (gx >= 0 && gy >= 0 && gx < 10 && gy < 10) seen.add(gx + gy * 10); } if (seen.size > 58 && !open) { open = 1; c.classList.add('gone'); quiz(); } };
        c.style.touchAction = 'none'; c.onpointerdown = e => { try { c.setPointerCapture(e.pointerId); } catch (q) { } p = null; ln(e); }; c.onpointermove = e => { if (e.buttons || e.pressure) ln(e); }; rep.hidden = true;
        const quiz = async () => { H.sfx('good'); await yes(w, n, 1); go(); }; await new Promise(q => go = q); alive(id); step(r); await wait(500); alive(id);
      }
      await H.say(one(PRAISE_W));
    },
    /* 13. construire le mot, lettre par lettre */
    async spell(id) {
      setPips(4); const T = mixA(NAMES.filter(n => n.length <= 4)).slice(0, 4).sort((a, b) => a.length - b.length);
      for (let r = 0; r < 4; r++) {
        clear(); const n = T[r]; bg(WORLD_ANIMALS[n].place); const b = animal(n, S, { ground: 1 }), A = WORLD_ANIMALS[n]; place(b, 50, 60, Math.min(.66, .5 * A.w / A.h) / A.k); const up = el('wltr', S), dn = el('wltr tray', S); let k = 0, go; const hs = [...n].map(l => { const q = el('wlh', up); q.textContent = l; return q; }); G._t = n;
        mixA([...n]).forEach(l => { const c = el('wl', dn, 'button'); c.textContent = l; c.style.setProperty('--c', one(['#ff7a2f', '#2ec4b6', '#7b61ff', '#ff5e7e', '#1e88e5'])); c.onclick = () => { if (l !== n[k]) { no(c); return; } hs[k].classList.add('full'); c.classList.add('used'); c.disabled = true; H.sfx('pop'); k++; H.say(l.toUpperCase()).then(() => { if (k === n.length && go) { const f = go; go = null; f(); } }); }; });
        ask(() => H.say(n)); await new Promise(q => go = q); alive(id); await yes(b, n); alive(id); step(r);
      }
    },
    /* 14. la voix magique : dis son nom, il arrive ! */
    async magic(id) {
      setPips(4); const T = mixA(NAMES).slice(0, 4), mic = H.mic && await H.mic.ready(); alive(id);
      for (let r = 0; r < 4; r++) {
        clear(); const n = T[r], A = WORLD_ANIMALS[n]; bg(A.place); const b = animal(n, S, { ground: 1, cls: 'far' }); place(b, 50, 74, Math.min(.8, .68 * A.w / A.h) / A.k); const m = el('wmic', S, 'button'), i = el('', m, 'img'); i.src = H.img(mic ? 'emoji/1f3a4.webp' : 'emoji/1f5e3.webp'); i.alt = ''; m.setAttribute('aria-label', 'Parler'); ask(() => H.say(`Say: ${n}!`)); let go, tries = 0, on; G._t = n;
        m.onclick = async () => { if (on) return; on = true; let ok = true; if (mic) { m.classList.add('on'); ok = await H.mic.hear(n); m.classList.remove('on'); } if (id !== run) return; if (ok || ++tries >= 3) go(); else { await H.say(n); on = false; } };
        await new Promise(q => go = q); alive(id); m.remove(); b.classList.remove('far'); b.classList.add('come'); await wait(900); await yes(b, n); alive(id); step(r);
      }
    },
    /* 15. qui est parti ? */
    async missing(id) {
      setPips(4);
      for (let r = 0; r < 4; r++) {
        clear(); const sc = r % 2 ? 'farm' : 'safari', set = mixA(of(sc)).slice(0, r > 1 ? 4 : 3), t = one(set); bg(sc); rep.hidden = true; const L = set.map((n, i) => place(animal(n, S, { ground: 1 }), ...[[25, 50, .36], [75, 51, .36], [28, 67, .38], [74, 68, .38]][i])); G._t = t;
        for (const b of L) { b.classList.add('jump'); await H.say(b.dataset.n); b.classList.remove('jump'); alive(id); } const cu = el('wcur', S); await wait(1100); alive(id); L.find(b => b.dataset.n === t).classList.add('gone'); await wait(500); cu.classList.add('open'); await wait(700); alive(id);
        let go, busy; const o = mixA([t, ...mixA(NAMES.filter(n => !set.includes(n))).slice(0, 2)]); cards(o, async (q, c) => { if (busy) return; if (q === t) { busy = true; const b = L.find(z => z.dataset.n === t); b.classList.remove('gone'); await yes(b, t); go(); } else { no(c); H.say(q); } }, 'low'); ask(() => H.say('Who is missing?')); await new Promise(q => go = q); alive(id); step(r);
      }
    },
  };
  const LIST = [['find', 'Trouve-le', 'farm', 'horse', 'Écoute, et touche le bon animal !'], ['photo', 'Safari photo', 'safari', 'elephant', 'Glisse pour regarder partout, et prends la photo !'], ['torch', 'La nuit', 'night', 'lion', 'Il fait nuit ! Cherche avec ta lampe.'], ['feed', 'À table !', 'farm', 'rabbit', "Donne-lui ce qu'il veut manger !"], ['run', 'Attrape-le', 'safari', 'zebra', "Attrape l'animal que tu entends !"], ['puzzle', 'Puzzle', 'puzzle', 'cow', 'Remets les morceaux à leur place !'], ['zoom', 'Zoom mystère', 'zoom', 'tiger', 'On voit de tout près ! Quel animal est-ce ?'], ['shadow', 'Les ombres', 'shadow', 'giraffe', "Mets chaque animal sur son ombre !"], ['count', 'Compte', 'farm', 'sheep', 'Touche chaque animal pour les compter !'], ['magic', 'Voix magique', 'forest', 'bear', "Dis son nom en anglais, et il arrive !"], ['scratch', 'Gratte', 'scratch', 'flamingo', 'Frotte avec ton doigt pour découvrir !'], ['pairs', 'Les paires', 'forest', 'cat', 'Retrouve les deux mêmes !'], ['sort', 'Ferme ou savane', 'safari', 'chicken', "Où habite cet animal ? Emmène-le chez lui !"], ['missing', 'Qui est parti ?', 'farm', 'dog', 'Regarde bien... Quelqu’un va partir !'], ['spell', 'Je construis', 'forest', 'pig', 'Touche les lettres dans l’ordre !']];

  function hub() {
    run++; current = null; H.hush && H.hush(); root.replaceChildren(); const w = el('whub', root), hd = el('whd', w), b = el('wbtn', hd, 'button'); b.innerHTML = ARROW; b.setAttribute('aria-label', 'Retour'); b.onclick = () => H.exit(); el('', hd, 'b').textContent = 'Les vrais animaux'; const g = el('wgrid', w);
    LIST.forEach(([k, fr, sc, n]) => { const t = el('wt t-' + sc, g, 'button'); t.dataset.g = k; const i = el('b', t, 'img'); i.src = H.img(`world/th_${sc === 'safari' ? 'safari' : sc === 'forest' || sc === 'shadow' || sc === 'scratch' ? 'forest' : 'farm'}.webp`); const a = el('a', t, 'img'); a.src = src(n); i.alt = a.alt = ''; el('n', t, 'span').textContent = fr; t.onclick = () => play(k); });
  }
  const ARROW = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 5l-7 7 7 7"/></svg>', SPK = '<svg width="40" height="40" viewBox="0 0 24 24" fill="#ff7a2f" stroke="#ff7a2f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11" fill="none"/></svg>';
  async function play(k) {
    const id = ++run; current = k; H.hush && H.hush(); root.replaceChildren(); S = el('wst g-' + k, root); top = el('wtop', root); const b = el('wbtn', top, 'button'); b.innerHTML = ARROW; b.setAttribute('aria-label', 'Retour'); b.onclick = hub; pips = el('wpips', top); el('wsp', top); rep = el('wrep', root, 'button'); rep.innerHTML = SPK; rep.setAttribute('aria-label', 'Réécouter'); rep.hidden = true;
    try { await H.say(LIST.find(q => q[0] === k)[4], 'fr'); alive(id); await G[k](id); alive(id); end(k); } catch (e) { if (e !== 0) { console.error(e); if (id === run) hub(); } }
  }
  function end(k) { rep.hidden = true; H.done(3); const e = el('wend', root), r = el('wer', e); for (let i = 0; i < 3; i++) { const s = el('', r, 'img'); s.src = H.img('emoji/2b50.webp'); s.alt = ''; s.style.animationDelay = i * .18 + 's'; } const a = el('wea', e, 'img'); a.src = src(one(NAMES)); a.alt = ''; const q = el('web', e), mk = (key, lab, f) => { const b = el('wbig', q, 'button'), i = el('', b, 'img'); i.src = H.img(`emoji/${key}.webp`); i.alt = ''; b.setAttribute('aria-label', lab); b.onclick = f; }; mk('1f501', 'Rejouer', () => play(k)); mk('1f43e', 'Autres jeux', hub); H.sfx('star'); for (let i = 0; i < 5; i++) setTimeout(() => e.isConnected && hearts(rnd(.2, .8) * root.clientWidth, rnd(.3, .6) * root.clientHeight, 9), i * 260); }
  return { open(r, h, g) { root = r; H = h; root.classList.add('w'); g ? play(g) : hub(); }, close() { run++; }, back() { if (current) { hub(); return true; } return false; }, G, LIST, play };
})();
