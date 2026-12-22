/* Conversations à écouter : une phrase à la fois, grande image, mot allumé pendant la voix, français au toucher */
'use strict';

Screens.talk = ({ id }, ctx) => {
  const T = TALKS.find(x => x.id === id);
  let i = 0, run = 0, auto = true, slow = false;
  const face = k => h('div', { class: 'tk-face' }, h('span', { class: 'tk-av' }, T.cast[k][1]), h('b', null, T.cast[k][0]));
  const faces = { a: face('a'), b: face('b') };
  const pic = h('div', { class: 'tk-pic' }), en = h('div', { class: 'tk-en' }), fr = h('button', { class: 'tk-fr' });
  const dots = h('div', { class: 'dots' }, T.lines.map(() => h('i')));
  const btn = (ic, lab, fn, cls = '') => h('button', { class: 'round big ' + cls, 'aria-label': lab, onclick: fn }, ic);
  const playB = btn('⏸️', 'Pause', () => { if (auto) { auto = false; run++; Voice.stop(); ui(); } else { auto = true; play(); } }, 'go');
  const slowB = btn('🐢', 'Lentement', () => { slow = !slow; ui(); play(); });
  const ui = () => {
    playB.replaceChildren(auto ? '⏸️' : '▶️'); playB.setAttribute('aria-label', auto ? 'Pause' : 'Écouter');
    slowB.classList.toggle('sel', slow);
  };
  const stage = h('div', { class: 'tk-stage', style: { background: `linear-gradient(180deg,#fff,${T.bg})` } }, pic, h('div', { class: 'tk-cast' }, faces.a, faces.b));
  const body = h('div', { class: 'tk' }, stage, h('div', { class: 'tk-box' }, en, fr), dots,
    h('div', { class: 'row center gap' }, btn('⏮️', 'Avant', () => go(i - 1)), slowB, playB, btn('⏭️', 'Après', () => go(i + 1))));

  // allume les mots l'un après l'autre, au rythme de la voix
  function light(ms, mine) {
    const ws = [...en.children], len = ws.map(w => w.textContent.length + 2), tot = len.reduce((a, b) => a + b, 0);
    let t = 0;
    ws.forEach((w, k) => { setTimeout(() => { if (mine !== run) return; ws.forEach(x => x.classList.remove('lit')); w.classList.add('lit'); }, t); t += ms * len[k] / tot; });
  }
  async function play() {
    const mine = ++run, L = T.lines[i];
    Voice.stop(); ui();
    Object.keys(faces).forEach(k => faces[k].classList.toggle('talking', k === L.w));
    await Voice.say(L.en, 'en', { rate: slow ? 0.75 : 0.95, pitch: L.w === 'a' ? 1.3 : 1, onStart: ms => mine === run && light(ms, mine) });
    if (mine !== run || !ctx.alive) return;
    [...en.children].forEach(x => x.classList.remove('lit')); Object.values(faces).forEach(f => f.classList.remove('talking'));
    await sleep(slow ? 1500 : 900);
    if (mine === run && ctx.alive && auto) go(i + 1);
  }
  function go(n) {
    if (n < 0) n = 0;
    if (n >= T.lines.length) { run++; return quiz(); }
    i = n; const L = T.lines[i];
    pic.replaceChildren(...splitEmoji(L.e).map(e => h('span', { class: 'pop-in' }, e)));
    en.className = 'tk-en ' + L.w;
    en.replaceChildren(...L.en.split(' ').map(w => h('span', { onclick: () => { run++; auto = false; ui(); Voice.stop(); Voice.say(w.replace(/[^A-Za-z'-]/g, '')); } }, w)));
    fr.replaceChildren('🇫🇷 ' + L.fr); fr.onclick = async () => { const a = auto; run++; Voice.stop(); await Voice.say(L.fr, 'fr'); if (a && ctx.alive && auto) play(); };
    dots.querySelectorAll('i').forEach((d, k) => d.classList.toggle('on', k <= i));
    play();
  }
  async function quiz() {
    let errors = 0;
    for (const Q of T.quiz) {
      if (!ctx.alive) return;
      let ok, first = true; const done = new Promise(r => ok = r);
      const ask = async () => { Voice.stop(); await Voice.say(Q.en); if (ctx.alive && Store.settings().frInstr) await Voice.say(Q.fr, 'fr'); };
      const grid = h('div', { class: 'choices n3' }, shuffle(Q.opts).map(e => { const b = h('button', { class: 'choice', 'data-key': e }, h('div', { class: 'vis emoji' }, e));
        b.addEventListener('click', async () => {
          if (e === Q.ok) { b.classList.add('right'); Sfx.good(); Voice.stop(); await Voice.say(pick(PRAISE)); ok(); }
          else { if (first) errors++; first = false; b.classList.add('wrong'); Sfx.bad(); setTimeout(() => b.classList.remove('wrong'), 600); ask(); }
        }); return b; }));
      body.replaceChildren(h('div', { class: 'prompt' }, h('button', { class: 'round big', 'aria-label': 'Réécouter', onclick: ask }, '🔊')), grid, h('p', { class: 'tk-q' }, Q.en));
      ask(); await done; await sleep(400);
    }
    if (!ctx.alive) return;
    Store.setDone('dialogues', 'talk-' + id);
    finishLesson({ id: 'free-talk-' + id, free: true }, errors === 0 ? 3 : 2);
  }
  setTimeout(() => ctx.alive && go(0), 300);
  return h('div', { class: 'screen talk' }, topBar(T.icon + ' ' + T.title), body);
};
