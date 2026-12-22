/* Branche les jeux « vrais animaux » sur l'appli : voix, micro, étoiles, retour */
'use strict';
Screens.world = (_, ctx) => {
  const root = h('div', { class: 'w' });
  const host = { img: p => p, sfx: n => Sfx[n] && Sfx[n](), hush: () => { Voice.stop(); Mic.stop(); },
    say: (t, l = 'en') => { Voice.stop(); return Voice.say(t, l); }, exit: () => Nav.back(),
    done: () => { Store.addBonus(1); Store.addActivity(); Sync.soon(); },
    mic: { ready: async () => Mic.available() && await Mic.ensurePermission(), hear: async w => { Voice.stop(); const r = await Mic.listen(); return !!r.heard.length && Mic.score(w, r.heard) >= 0.5; } } };
  Nav.onLeave(ctx, () => World.close());
  setTimeout(() => ctx.alive && World.open(root, host), 0);
  return root;
};
{ const back = window.appBack; window.appBack = () => { const w = document.querySelector('.w'); return w && World.back() ? 'true' : back(); }; }
