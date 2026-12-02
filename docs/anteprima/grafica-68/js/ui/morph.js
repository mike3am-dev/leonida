/**
 * Ridisegno senza lampi (Mike, 27/11: «non voglio più dirtelo»).
 * Quando una pagina si ridisegna perché hai toccato qualcosa (una spunta, un contatore), invece di buttare via tutto e
 * rimettere l'HTML nuovo si confronta il vecchio col nuovo e si cambia solo quello che è diverso: le immagini che restano
 * uguali non vengono toccate, quindi Safari non le ricarica e non «flashano». Vale per tutte le pagine (app.js).
 */
const SRC0 = 'src0';

/** Dopo ogni disegno: ogni immagine ricorda con che indirizzo è nata (poi nitidezza e ripieghi lo cambiano) */
export function remember(root) {
  for (const im of root.querySelectorAll('img')) if (im.dataset[SRC0] === undefined) im.dataset[SRC0] = im.getAttribute('src') || '';
}

function sameImg(a, b) {
  return a.dataset[SRC0] !== undefined && a.dataset[SRC0] === (b.getAttribute('src') || '') && a.className.replace(/\s*is-loaded/, '') === b.className;
}

function attrs(a, b) {
  for (const { name } of [...a.attributes]) { if (a.tagName === 'DETAILS' && name === 'open') continue;   // un riquadro aperto resta aperto
    if (!b.hasAttribute(name)) a.removeAttribute(name); }
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  if (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') { if (a !== document.activeElement && a.type !== 'file') { const v = b.getAttribute('value'); if (v !== null && a.value !== v) a.value = v; } }
}

function kids(a, b) {
  let x = a.firstChild, y = b.firstChild;
  while (x || y) {
    const nx = x?.nextSibling, ny = y?.nextSibling;
    if (!y) a.removeChild(x);
    else if (!x) a.appendChild(y);
    else if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName) a.replaceChild(y, x);
    else if (x.nodeType === 3 || x.nodeType === 8) { if (x.data !== y.data) x.data = y.data; }
    else if (x.nodeName === 'IMG') { if (!sameImg(x, y)) a.replaceChild(y, x); }
    else if (x.nodeType === 1 && x.hasAttribute('data-ink')) { if (!x.isEqualNode(y)) a.replaceChild(y, x); }   // testo coperto dallo scudo: si rimette nuovo, così la polvere si rimonta
    else if (x.namespaceURI !== 'http://www.w3.org/1999/xhtml') { if (!x.isEqualNode(y)) a.replaceChild(y, x); }   // svg: uguale o sostituito
    else if (!x.isEqualNode(y)) { attrs(x, y); kids(x, y); }
    x = nx; y = ny;
  }
}

/** Porta il contenuto di `el` a `html` cambiando il meno possibile */
export function morph(el, html) {
  const t = document.createElement('template'); t.innerHTML = html;
  kids(el, t.content); remember(el);
}
