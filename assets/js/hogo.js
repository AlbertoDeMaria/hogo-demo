(() => {
  const d = document;
  const base = d.body.dataset.base || '/';
  const ridotto = matchMedia('(prefers-reduced-motion: reduce)');
  const foto = (nome, w = 960) => `${base}assets/img/${nome}-${w}.webp`;
  const json = (sel, dove = d) => JSON.parse(dove.querySelector(sel)?.textContent || '[]');
  const versione = new URL(d.currentScript?.src || location.href).searchParams.get('v') || '';
  window.HOGO = true;
  let variante = d.body.dataset.home || new URLSearchParams(location.search).get('home') || '1';
  if (!/^[1-4]$/.test(variante)) variante = '1';
  try {
    const home = d.body.dataset.home;
    if (home) sessionStorage.setItem('hogo-home', JSON.stringify({ n: home, href: location.pathname }));
    else if (new URLSearchParams(location.search).has('home')) sessionStorage.setItem('hogo-home', JSON.stringify({ n: variante, href: `${base}${variante === '1' ? '' : `home-${variante}/`}` }));
    const s = JSON.parse(sessionStorage.getItem('hogo-home') || 'null');
    if (s && !home) {
      variante = s.n;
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
    const cornice = sez.querySelector('.indice__anteprima .cornice');
    const testo = sez.querySelector('.indice__anteprima .rientro');
    const attiva = i => {
      cambiaFoto(cornice, dati[i].foto, 960);
      testo.textContent = dati[i].perche;
    };
    righe.forEach((r, i) => {
      r.addEventListener('mouseenter', () => attiva(i));
      r.addEventListener('focus', () => attiva(i));
    });
    attiva(0);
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
  const STILI = {
    1: { strati: ['terra', 'curve', 'maestre', 'fiumi', 'principale', 'gallerie', 'autostrada', 'ferrovia'],
      voci: [['curva', 'Curve di livello ogni {passo} m'], ['strada', 'Strade principali'], ['ferrovia', 'Ferrovia'], ['segno', 'Tavole di Hogo']] },
    2: { strati: ['terra', 'costruito', 'terziaria', 'secondaria', 'principale', 'gallerie', 'autostrada'],
      voci: [['autostrada', 'Autostrade'], ['strada', 'Strade'], ['segno', 'Tavole di Hogo']] },
    3: { strati: ['mare', 'terra', 'secondaria', 'principale', 'gallerie', 'autostrada'],
      voci: [['mare', 'Mare'], ['strada', 'Strade principali'], ['segno', 'Tavole di Hogo']] },
    4: { strati: ['terra', 'costruito', 'terziaria', 'secondaria', 'principale', 'autostrada', 'ferrovia'],
      voci: [['costruito', 'Centri abitati'], ['strada', 'Strade'], ['segno', 'Tavole di Hogo']] },
  };
  const REGIONI = { liguria: { nome: 'Liguria', passo: 50, mare: [44.31, 8.86] }, badia: { nome: 'Alta Badia', passo: 100 } };
  const datiMappe = {};
  const carica = f => (datiMappe[f] ||= fetch(`${base}assets/mappe/${f}.json?v=${versione}`).then(r => r.json()));
  const regioneDi = t => (t.lat > 46 ? 'badia' : 'liguria');
  const avviaMappe = () => d.querySelectorAll('[data-mappa]').forEach(el => {
    const tipo = el.dataset.mappa;
    const pagina = tipo === 'pagina';
    const libera = tipo !== 'articolo';
    const stile = STILI[variante];
    const luoghi = json('.dati-luoghi', el.parentElement);
    el.classList.add(`mappa--v${variante}`);
    if (variante === '3' && !d.getElementById('righe-mare')) d.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><pattern id="righe-mare" patternUnits="userSpaceOnUse" width="5" height="5"><rect width="5" height="1"/></pattern></defs></svg>');
    const m = L.map(el, {
      zoomControl: true, scrollWheelZoom: pagina, dragging: pagina || !L.Browser.mobile, tap: false,
      keyboard: true, attributionControl: false, zoomSnap: 0.25, maxZoom: 14, maxBoundsViscosity: 1,
      renderer: L.svg({ padding: 0.6 }),
      zoomAnimation: !ridotto.matches, fadeAnimation: !ridotto.matches, markerZoomAnimation: !ridotto.matches,
    });
    m.createPane('nomi').style.zIndex = 450;
    let regione = 'liguria';
    const legenda = L.DomUtil.create('div', `legenda${tipo === 'articolo' ? ' legenda--breve' : ''}`);
    L.DomEvent.disableClickPropagation(legenda);
    const titolo = libera
      ? `<p class="legenda__regioni">${Object.entries(REGIONI).map(([k, r]) => `<button type="button" data-regione="${k}" aria-pressed="${k === regione}">${r.nome}</button>`).join('<span aria-hidden="true">·</span>')}</p>`
      : `<p class="legenda__titolo">${REGIONI[regione].nome}</p>`;
    legenda.innerHTML = `${titolo}<ul class="legenda__voci">${stile.voci.map(([k, t]) => `<li><span class="campione campione--${k}" aria-hidden="true"></span><span data-testo="${t}">${t}</span></li>`).join('')}</ul>`
      + (L.Browser.mobile && !pagina ? '<p class="legenda__aiuto">Due dita per muovere la mappa</p>' : '')
      + `<p class="legenda__fonti">Dati © <a href="https://www.openstreetmap.org/copyright" rel="noopener" target="_blank">OpenStreetMap</a>${stile.strati.includes('curve') ? ' · rilievo Terrain Tiles (SRTM, EU-DEM)' : ''}</p>`;
    const passo = () => legenda.querySelectorAll('[data-testo]').forEach(s => { s.textContent = s.dataset.testo.replace('{passo}', REGIONI[regione].passo); });
    passo();
    new (L.Control.extend({ onAdd: () => legenda }))({ position: 'topright' }).addTo(m);
    const scala = L.control.scale({ imperial: false, maxWidth: 96, position: 'topright' }).addTo(m);
    legenda.appendChild(scala.getContainer());
    const strati = L.layerGroup().addTo(m);
    const disegnate = {};
    const disegna = async reg => {
      if (disegnate[reg]) return disegnate[reg];
      const [g, ...geo] = await Promise.all([carica(`${reg}/info`), ...stile.strati.map(k => carica(`${reg}/${k}`))]);
      stile.strati.forEach((k, i) => L.geoJSON(geo[i], { className: `m-${k}`, interactive: false }).addTo(strati));
      const nomi = REGIONI[reg].mare ? [...g.nomi, { n: 'Mar Ligure', r: 0, p: REGIONI[reg].mare }] : g.nomi;
      nomi.forEach(x => L.marker(x.p, {
        icon: L.divIcon({ className: `m-nome m-nome--${x.r}${x.a ? ` m-nome--${x.a}` : ''}`, html: `<span>${x.n}</span>`, iconSize: null }), interactive: false, keyboard: false, pane: 'nomi',
      }).addTo(strati));
      return (disegnate[reg] = L.latLngBounds([g.bbox[1], g.bbox[0]], [g.bbox[3], g.bbox[2]]));
    };
    const nomiPerZoom = () => {
      const z = m.getZoom();
      el.classList.toggle('z2', z >= 10.25);
      el.classList.toggle('z3', z >= 11.25);
      el.classList.toggle('z4', z >= 12.25);
    };
    m.on('zoomend', nomiPerZoom);
    const inquadra = async (reg, anima = false) => {
      regione = reg;
      const stretto = innerWidth < 900;
      const bl = el.parentElement.querySelector('.blocco');
      const sotto = libera && stretto; // su telefono la legenda della pagina Mappa e dell'apertura scende sopra il blocco
      if (sotto) Object.assign(legenda.parentElement.style, { top: 'auto', bottom: `${(bl ? bl.offsetHeight + 16 : 0) + 12}px` });
      m.setMaxBounds(null);
      m.setMinZoom(0);
      if (tipo === 'articolo') m.setView([44.405, 8.99], stretto ? 12 : 12.75, { animate: false });
      else m.fitBounds(L.latLngBounds(luoghi.filter(t => regioneDi(t) === reg).map(t => [t.lat, t.lng])), {
        paddingTopLeft: [stretto ? 24 : 72, sotto ? 112 : stretto ? legenda.offsetHeight + 112 : 120],
        paddingBottomRight: [stretto ? 24 : 72, (bl ? bl.offsetHeight + 16 : 0) + 40 + (sotto ? legenda.offsetHeight + 12 : 0)], animate: anima && !ridotto.matches,
      });
      nomiPerZoom();
      const limiti = await disegna(reg).catch(() => null);
      if (!limiti) return;
      m.setMinZoom(m.getBoundsZoom(limiti, true));
      m.setMaxBounds(limiti);
      legenda.querySelectorAll('[data-regione]').forEach(b => b.setAttribute('aria-pressed', b.dataset.regione === reg));
      passo();
    };
    legenda.querySelectorAll('[data-regione]').forEach(b => b.addEventListener('click', () => inquadra(b.dataset.regione, true)));
    inquadra(regione);
    const blocco = el.parentElement.querySelector('[data-blocco-mappa]');
    let attivo = null;
    luoghi.forEach(t => {
      const n = String(t.n).padStart(2, '0');
      const icona = L.divIcon({ className: '', html: `<span class="segno${t.n === 1 ? ' attivo' : ''}" data-n="${n}">${n}</span>`, iconSize: [26, 26], iconAnchor: [13, 13] });
      const segno = L.marker([t.lat, t.lng], { icon: icona, keyboard: true, title: t.nome, alt: t.nome }).addTo(m);
      segno.bindTooltip(t.nome, { className: 'etichetta-mappa', direction: 'top', offset: [0, -16] });
      if (t.n === 1) attivo = segno;
      segno.on('click', () => {
        if (!blocco) return (location.href = `${base}mappa/`);
        attivo?.getElement()?.firstChild.classList.remove('attivo');
        segno.getElement().firstChild.classList.add('attivo');
        attivo = segno;
        const campo = n => blocco.querySelector(`[data-campo="${n}"]`);
        campo('numero').textContent = `${n}/14`;
        campo('luogo').textContent = [t.localita, t.regione].filter(Boolean).join(', ');
        campo('nome').textContent = t.nome;
        campo('via').textContent = t.indirizzo;
        campo('coordinate').textContent = t.gms;
        campo('indirizzo').href = `https://www.google.com/maps/search/?api=1&query=${t.lat},${t.lng}`;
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
