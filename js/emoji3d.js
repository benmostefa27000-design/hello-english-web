/* Remplace chaque emoji affiché par son image 3D (même rendu sur tous les téléphones). */
'use strict';
(() => {
  if (!(window.Intl && Intl.Segmenter)) return;
  const seg = new Intl.Segmenter('fr', { granularity: 'grapheme' });
  const maybe = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u;
  const color = /\p{Emoji_Presentation}|\ufe0f|\u20e3|\u200d/u;
  const key = s => [...s].map(c => c.codePointAt(0).toString(16)).filter(c => c !== 'fe0f').map(c => c.padStart(4, '0')).join('-');
  function swap(node) {
    const t = node.nodeValue, p = node.parentElement;
    if (!t || !p || !maybe.test(t) || p.closest('svg,textarea,script,style')) return;
    const out = []; let txt = '', n = 0;
    for (const { segment: s } of seg.segment(t)) {
      const k = color.test(s) ? key(s) : ''; // les symboles simples (♥ ▶ ✔) restent du texte, colorés par le CSS
      if (k && EMOJI3D.has(k)) {
        if (txt) out.push(txt); txt = ''; n++;
        const i = new Image(); i.className = 'e3d'; i.alt = s; i.draggable = false; i.src = `emoji/${k}.webp`; out.push(i);
      } else txt += s;
    }
    if (n) { if (txt) out.push(txt); node.replaceWith(...out); }
  }
  function walk(root) {
    if (root.nodeType === 3) return swap(root);
    if (root.nodeType !== 1) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [];
    while (w.nextNode()) list.push(w.currentNode);
    list.forEach(swap);
  }
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(walk))).observe(document.body, { childList: true, subtree: true });
  walk(document.body);
})();
