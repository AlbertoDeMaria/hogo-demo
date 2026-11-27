(() => {
  const d = document;
  const base = d.body.dataset.base || '/';
  const ridotto = matchMedia('(prefers-reduced-motion: reduce)');
  const foto = (nome, w = 960) => `${base}assets/img/${nome}-${w}.webp`;
  const json = (sel, dove = d) => JSON.parse(dove.querySelector(sel)?.textContent || '[]');
  window.HOGO = true;
  try {
    const home = d.body.dataset.home;
    if (home) sessionStorage.setItem('hogo-home', JSON.stringify({ n: home, href: location.pathname }));
    const s = JSON.parse(sessionStorage.getItem('hogo-home') || 'null');
    if (s && !home) {
      d.querySelectorAll('[data-home-link]').forEach(a => { a.href = s.href; });
      d.querySelector(`[data-versione="${s.n}"]`)?.setAttribute('aria-current', 'page');
    }
  } catch {  }
  const io = new IntersectionObserver(voci => {
    voci.filter(v => v.isIntersecting).map(v => v.target)
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
      .forEach(el => { el.classList.add('visibile'); io.unobserve(el); });
  }, { rootMargin: '0px 0px -8% 0px' });
  d.querySelectorAll('[data-rivela], [data-foto]').forEach(el => {
    [...el.children].forEach((c, i) => c.style.setProperty('--i', i));
    io.observe(el);
  });
  const menu = d.querySelector('[data-menu]');
  const bottoni = d.querySelectorAll('[aria-controls="menu"]');
  let prima = null;
  const apri = cerca => {
    prima = d.activeElement;
    menu.hidden = false;
    void menu.offsetWidth;
    menu.classList.add('aperto');
    d.body.classList.add('bloccato');
    bottoni.forEach(b => b.setAttribute('aria-expanded', 'true'));
    (cerca ? menu.querySelector('input') : menu.querySelector('[data-chiudi-menu].link')).focus({ preventScroll: true });
  };
  const chiudi = () => {
    menu.classList.remove('aperto');
    d.body.classList.remove('bloccato');
    bottoni.forEach(b => b.setAttribute('aria-expanded', 'false'));
    setTimeout(() => { if (!menu.classList.contains('aperto')) menu.hidden = true; }, 260);
    prima?.focus({ preventScroll: true });
  };
  d.addEventListener('click', e => {
    const a = e.target.closest('[data-apri-menu]');
    if (a) return apri(a.dataset.apriMenu === 'cerca');
    if (e.target.closest('[data-chiudi-menu]')) chiudi();
  });
  d.addEventListener('keydown', e => {
    if (menu.hidden) return;
    if (e.key === 'Escape') return chiudi();
    if (e.key !== 'Tab') return;
    const f = [...menu.querySelectorAll('a[href], button, input')].filter(x => x.offsetParent);
    if (e.shiftKey && d.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
    else if (!e.shiftKey && d.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
  });
  const indiceRicerca = json('#dati-ricerca');
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const voci = menu.querySelector('[data-voci-menu]');
  const risultati = menu.querySelector('[data-risultati]');
  const nessuno = menu.querySelector('[data-nessuno]');
  menu.querySelector('[data-cerca]').addEventListener('submit', e => {
    e.preventDefault();
    risultati.querySelector('a')?.click();
  });
  menu.querySelector('input').addEventListener('input', e => {
    const q = norm(e.target.value.trim());
    voci.hidden = !!q;
    const trovati = q ? indiceRicerca.filter(v => norm(`${v.nome} ${v.info}`).includes(q)).slice(0, 12) : [];
    risultati.hidden = !trovati.length;
    nessuno.hidden = !q || trovati.length > 0;
    risultati.replaceChildren(...trovati.map(v => {
      const li = d.createElement('li');
      const a = li.appendChild(d.createElement('a'));
      a.href = v.link;
      a.append(Object.assign(d.createElement('span'), { textContent: v.nome }), Object.assign(d.createElement('span'), { className: 't-mono', textContent: v.info }));
      return li;
    }));
  });
  const cambiaFoto = (cornice, nome, w) => {
    const vecchia = cornice.querySelector('img:not(.via)');
    cornice.querySelector('.vuoto')?.remove();
    if (!nome) {
      vecchia?.classList.add('via');
      cornice.insertAdjacentHTML('beforeend', '<span class="vuoto t-mono" aria-hidden="true">Foto in arrivo</span>');
      return;
    }
    if (vecchia && vecchia.src.endsWith(foto(nome, w).split('/').pop())) return;
    const nuova = new Image();
    nuova.alt = '';
    nuova.className = 'via' + (vecchia?.classList.contains('foto-piena') ? ' foto-piena' : '');
    nuova.decoding = 'async';
    nuova.src = foto(nome, w);
    nuova.addEventListener('load', () => {
      cornice.appendChild(nuova);
      requestAnimationFrame(() => {
        nuova.classList.remove('via');
        cornice.querySelectorAll('img').forEach(i => { if (i !== nuova) { i.classList.add('via'); setTimeout(() => i.remove(), 700); } });
      });
    }, { once: true });
  };
  d.querySelectorAll('.indice').forEach(sez => {
    const dati = json('#dati-indice', sez);
    const righe = [...sez.querySelectorAll('.indice__riga')];
    const barra = sez.querySelector('.indice__barra');
    const cornice = sez.querySelector('.indice__anteprima .cornice');
    const testo = sez.querySelector('.indice__anteprima .rientro');
    const attiva = i => {
      righe.forEach((r, k) => r.classList.toggle('attiva', k === i));
      barra.style.transform = `translateY(${righe[i].parentElement.offsetTop + righe[i].offsetTop}px)`;
      cambiaFoto(cornice, dati[i].foto, 960);
      testo.textContent = dati[i].perche;
    };
    righe.forEach((r, i) => {
      r.addEventListener('mouseenter', () => attiva(i));
      r.addEventListener('focus', () => attiva(i));
    });
    attiva(0);
    addEventListener('resize', () => attiva(righe.findIndex(r => r.classList.contains('attiva'))));
  });
  d.querySelectorAll('[data-unatavola]').forEach(sez => {
    const seq = json('#dati-una', sez);
    const campo = n => sez.querySelector(`[data-campo="${n}"]`);
    const mini = [...sez.querySelectorAll('[data-vai]')];
    let i = 1;
    const vai = k => {
      i = (k + seq.length) % seq.length;
      const t = seq[i];
      campo('etichetta').textContent = `${String(t.pos).padStart(2, '0')}/14 · Tavola · ${t.localita || t.regione}`;
      campo('nome').textContent = t.nome;
      campo('perche').textContent = t.perche;
      campo('dist').textContent = t.dist;
      campo('contatore').textContent = `${String(t.pos).padStart(2, '0')} / 14`;
      cambiaFoto(sez.querySelector('.unatavola__foto'), t.foto, 1440);
      const da = Math.min(Math.max(i - 1, 0), seq.length - 5);
      const vicine = [da, da + 1, da + 2, da + 3, da + 4].filter(x => x !== i).slice(0, 4);
      mini.forEach((b, k) => {
        const v = seq[vicine[k]];
        b.dataset.vai = vicine[k];
        b.setAttribute('aria-label', v.nome);
        b.querySelector('.t-mono').textContent = String(v.pos).padStart(2, '0');
        const img = b.querySelector('img');
        if (img && v.foto) { img.removeAttribute('srcset'); img.src = foto(v.foto, 480); }
        if (img) img.style.visibility = v.foto ? '' : 'hidden';
      });
    };
    mini.forEach(b => b.addEventListener('click', () => vai(+b.dataset.vai)));
    sez.querySelectorAll('[data-passo]').forEach(b => b.addEventListener('click', () => vai(i + +b.dataset.passo)));
    sez.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') vai(i + 1);
      if (e.key === 'ArrowLeft') vai(i - 1);
    });
    mini.forEach((b, k) => { b.dataset.vai = [0, 2, 3, 4][k]; });
  });
  d.querySelectorAll('[data-elenco]').forEach(ul => {
    const sel = [...d.querySelectorAll('[data-filtro]')];
    const conto = d.querySelector('[data-conto]');
    const vuoto = d.querySelector('[data-vuoto]');
    const filtra = () => {
      let n = 0;
      ul.querySelectorAll('li').forEach(li => {
        const ok = sel.every(s => !s.value || li.dataset[s.dataset.filtro] === s.value);
        li.hidden = !ok;
        n += ok;
      });
      conto.textContent = `${n} risultat${n === 1 ? 'o' : 'i'}`;
      vuoto.hidden = n > 0;
    };
    sel.forEach(s => s.addEventListener('change', filtra));
  });
  d.querySelectorAll('[data-news]').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    const campo = f.querySelector('input');
    f.querySelector('[data-news-esito]').textContent = campo.checkValidity() && campo.value
      ? 'Questa è una demo: l’iscrizione non è ancora attiva.'
      : 'Scrivi un indirizzo email valido.';
  }));
  const avviaMappe = () => d.querySelectorAll('[data-mappa]').forEach(el => {
    const tipo = el.dataset.mappa;
    const luoghi = json('.dati-luoghi', el.parentElement);
    const libera = tipo === 'pagina';
    const m = L.map(el, {
      zoomControl: libera, scrollWheelZoom: libera, dragging: libera || !L.Browser.mobile, tap: false,
      keyboard: libera, attributionControl: false, zoomSnap: 0.25,
      zoomAnimation: !ridotto.matches, fadeAnimation: !ridotto.matches, markerZoomAnimation: !ridotto.matches,
    });
    L.control.attribution({ position: 'topright', prefix: false }).addTo(m);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m);
    const stretto = innerWidth < 900;
    m.setView([44.416, 8.968], stretto ? 12.25 : 13.25);
    if (tipo === 'articolo') m.setView([44.419, 9.0131], stretto ? 13.5 : 14);
    if (libera) m.setView([44.405, 8.985], stretto ? 11.5 : 12.25);
    const blocco = d.querySelector('[data-blocco-mappa]');
    let attivo = null;
    luoghi.forEach(t => {
      const icona = L.divIcon({ className: '', html: `<span class="segno${t.n === 1 ? ' attivo' : ''}">${String(t.n).padStart(2, '0')}</span>`, iconSize: [26, 26], iconAnchor: [13, 13] });
      const segno = L.marker([t.lat, t.lng], { icon: icona, keyboard: libera, title: t.nome, alt: t.nome }).addTo(m);
      segno.bindTooltip(t.nome, { className: 'etichetta-mappa', direction: 'top', offset: [0, -16] });
      if (t.n === 1) attivo = segno;
      segno.on('click', () => {
        if (!blocco) return (location.href = `${base}mappa/`);
        attivo?.getElement()?.firstChild.classList.remove('attivo');
        segno.getElement().firstChild.classList.add('attivo');
        attivo = segno;
        const campo = n => blocco.querySelector(`[data-campo="${n}"]`);
        campo('nome').textContent = t.nome;
        campo('indirizzo').textContent = t.n === 1 ? 'Via Francesco Mignone, 8, 16133 Genova GE' : [t.localita, t.regione].filter(Boolean).join(', ');
        campo('portami').href = `https://www.google.com/maps/dir/?api=1&destination=${t.lat},${t.lng}`;
        m.panTo([t.lat, t.lng], { animate: !ridotto.matches });
      });
    });
  });
  if (d.querySelector('[data-mappa]')) {
    if (window.L) avviaMappe();
    else addEventListener('load', () => window.L && avviaMappe());
  }
})();
