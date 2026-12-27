/* Reportes de inspección (neutra: cada obra elige la empresa que sale en el PDF)
   Datos pensados para unirse después a la app de obra:
   empresa {id, nombre, telefono, color, logo:{ref,w,h}}
   obra    {id, nombre, empresaId, cliente, direccion}
   reporte {id, obraId, obra, numero, nombre, empresaId, ubicacion, fecha, inspector, cliente, tipo, recibe,
            estado, resumen, recomendaciones[], hallazgos[]}
   hallazgo {id, titulo, nota, descripcion, severidad, recomendacion, categoria, ubicacion, responsable, estado,
             fotos:[{id, orig, marcada, w, h, marcas[], hora}]}
   Fotos: "a:<id>" en la nube (assets), "l:<id>" en el dispositivo. */
{
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const hoy = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const ahoraHora = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const nowISO = () => new Date().toISOString();
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const fechaCorta = (iso) => { const [y, m, d] = (iso || '').split('-').map(Number); return y && m && d ? d + ' ' + MESES[m - 1] + ' ' + y : ''; };
  const SEVS = ['Baja', 'Media', 'Alta', 'Crítica'];
  const SEVC = { 'Crítica': 'var(--c-crit)', 'Alta': 'var(--c-alta)', 'Media': 'var(--c-media)', 'Baja': 'var(--c-baja)' };
  const CATS = ['Tablaroca', 'Plafón', 'Pintura', 'Acabados', 'Instalaciones', 'Estructura', 'Herrería', 'Limpieza', 'Seguridad', 'Otro'];
  const TIPOS = ['Visita de obra', 'Inspección de acabados', 'Revisión de tablaroca y plafones', 'Supervisión de avance', 'Recepción de obra', 'Revisión de seguridad', 'Lista de pendientes'];
  const COLORES_EMP = ['#1f2933', '#1f3a5f', '#2a64c5', '#1c2420', '#2f6b4f', '#8a1c1c', '#c2571a', '#5b5f66'];
  const DEF_EMP = [
    { id: 'cyl', nombre: 'Coss y León', telefono: '', color: '#1f3a5f', logo: null },
    { id: 'ra', nombre: 'RA Sistemas Constructivos', telefono: '', color: '#1c2420', fondoLogo: true, logo: { ref: 'builtin:ra', w: 420, h: 385 } }
  ];
  const RECS = {
    'Tablaroca': 'Corregir la instalación (fijación, juntas, cinta y compuesto) y verificar el acabado antes de pintar.',
    'Plafón': 'Revisar colgantes, canales y nivelación; corregir y verificar con nivel antes de cerrar.',
    'Pintura': 'Resanar, lijar y aplicar las manos necesarias hasta lograr un acabado uniforme.',
    'Acabados': 'Corregir el detalle de acabado y verificar en la siguiente revisión.',
    'Instalaciones': 'Coordinar con la especialidad la corrección antes de cerrar muros o plafones.',
    'Estructura': 'Revisar con el responsable de estructura y corregir antes de continuar con acabados.',
    'Herrería': 'Corregir la fijación o el acabado de la herrería y verificar alineación.',
    'Limpieza': 'Programar limpieza del área y retirar residuos.',
    'Seguridad': 'Corregir de inmediato la condición insegura y señalizar el área.',
    'Otro': 'Corregir el detalle y verificar en la siguiente inspección.'
  };
  const ICON = {
    cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    gal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>',
    pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20l4-1 11-11-3-3L5 16z"/></svg>',
    ai: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>',
    pdf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M9 13h6M9 17h6"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 5v14M5 12h14"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    tpl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 5h16M4 10h16M4 15h10M4 20h7"/></svg>',
    flecha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 19L19 5M10 5h9v9"/></svg>',
    cota: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 12h16M4 12l4-3.5M4 12l4 3.5M20 12l-4-3.5M20 12l-4 3.5M4 6v12M20 6v12"/></svg>',
    circulo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><ellipse cx="12" cy="12" rx="9" ry="7"/></svg>',
    rect: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="4" y="6" width="16" height="12" rx="1"/></svg>',
    lapiz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M3 17c3-6 5 2 8-3s4-6 6-3 2 4 4 2"/></svg>',
    texto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 6V4h14v2M12 4v16M9 20h6"/></svg>',
    grosor: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.6"/><circle cx="11" cy="12" r="2.6"/><circle cx="18.5" cy="12" r="3.8"/></svg>',
    obra: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6"/></svg>'
  };

  const S = { store: null, reps: [], obras: [], empGuardadas: [], perfil: {}, ai: null, aiImg: 1, dict: null, dl: null, view: 'lista', obraId: null, repId: null, halId: null, empId: null, blobs: new Map(), urls: new Map() };
  const use = (name, ms = 12000) => {
    if (!window.claude || !window.claude.use) return Promise.resolve(null);
    return Promise.race([window.claude.use(name).catch(() => null), sleep(ms).then(() => null)]);
  };

  // ---------- avisos ----------
  let toastT;
  function toast(msg, ms = 3200) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
  function busy(on, txt) { $('busy').classList.toggle('on', !!on); if (txt) $('busyTxt').textContent = txt; }
  function dialog({ titulo, texto, input, valor, ok = 'Aceptar', cancel = 'Cancelar', peligro }) {
    return new Promise((res) => {
      const c = $('dlgCard');
      c.innerHTML = '<h3>' + esc(titulo) + '</h3>' + (texto ? '<p>' + esc(texto) + '</p>' : '') +
        (input ? '<input id="dlgIn" autocomplete="off">' : '') +
        '<div class="row">' + (cancel ? '<button class="btn" id="dlgNo">' + esc(cancel) + '</button>' : '') +
        '<button class="btn ' + (peligro ? 'del' : 'pri') + '" id="dlgSi">' + esc(ok) + '</button></div>';
      $('dlg').classList.add('on');
      const inp = $('dlgIn');
      if (inp) { inp.value = valor || ''; setTimeout(() => inp.focus(), 50); inp.onkeydown = (e) => { if (e.key === 'Enter') fin(true); }; }
      function fin(v) { $('dlg').classList.remove('on'); res(v ? (input ? inp.value : true) : (input ? null : false)); }
      $('dlgSi').onclick = () => fin(true);
      if ($('dlgNo')) $('dlgNo').onclick = () => fin(false);
    });
  }

  // ---------- almacenamiento local (IndexedDB) ----------
  function idbOpen() {
    return new Promise((res, rej) => {
      try {
        const r = indexedDB.open('ra-inspeccion', 1);
        r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('fotos'); };
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      } catch (e) { rej(e); }
    });
  }
  let idbP = null;
  const idb = () => (idbP = idbP || idbOpen().catch(() => null));
  async function idbDo(store, mode, fn) {
    const db = await idb(); if (!db) throw new Error('sin idb');
    return new Promise((res, rej) => {
      const tx = db.transaction(store, mode); const st = tx.objectStore(store);
      const r = fn(st); tx.oncomplete = () => res(r && r.result); tx.onerror = () => rej(tx.error);
    });
  }
  const idbGet = (s, k) => idbDo(s, 'readonly', (st) => st.get(k));
  const idbPut = (s, k, v) => idbDo(s, 'readwrite', (st) => st.put(v, k));
  const idbDel = (s, k) => idbDo(s, 'readwrite', (st) => st.delete(k));
  const idbAll = (s) => idbDo(s, 'readonly', (st) => st.getAll());
  const TIPOS_DOC = ['reporte', 'obra', 'empresa'];

  async function localStore() {
    try { await idbPut('kv', '__prueba', 1); } catch (e) { return null; }
    return {
      kind: 'local',
      async all() { return (await idbAll('kv')).filter((x) => x && TIPOS_DOC.includes(x.tipoDoc)); },
      async perfil() { return (await idbGet('kv', 'perfil')) || {}; },
      async put(key, obj) { await idbPut('kv', key, clone(obj)); },
      async remove(key) { await idbDel('kv', key); },
      async putPhoto(blob) { const id = 'l:' + rid(); await idbPut('fotos', id, blob); return id; },
      async delPhoto(ref) { await idbDel('fotos', ref).catch(() => {}); }
    };
  }
  function memStore() {
    const m = new Map();
    return {
      kind: 'memoria',
      async all() { return [...m.values()].filter((x) => TIPOS_DOC.includes(x.tipoDoc)).map(clone); },
      async perfil() { return m.get('perfil') || {}; },
      async put(key, obj) { m.set(key, clone(obj)); },
      async remove(key) { m.delete(key); },
      async putPhoto(blob) { const id = 'l:' + rid(); S.blobs.set(id, blob); return id; },
      async delPhoto() {}
    };
  }
  async function cloudStore() {
    const [db, user, assets] = await Promise.all([use('db'), use('user'), use('assets')]);
    if (!db || !user || !assets) return null;
    let uid = null;
    try { uid = await user.id(); } catch (e) { uid = null; }
    if (!uid) return null;
    const col = db.collection('data/users/' + uid);
    const colas = new Map();
    const enCola = (k, fn) => { const p = (colas.get(k) || Promise.resolve()).then(fn, fn); colas.set(k, p.catch(() => {})); return p; };
    return {
      kind: 'nube',
      async all() {
        const snap = await Promise.race([col.get(), sleep(15000).then(() => { throw new Error('tiempo'); })]);
        return snap.docs.filter((d) => d.exists).map((d) => clone(d.data())).filter((x) => TIPOS_DOC.includes(x.tipoDoc));
      },
      async perfil() { const s = await col.doc('perfil').get(); return s.exists ? clone(s.data()) : {}; },
      put(key, obj) { const d = clone(obj); return enCola(key, () => col.doc(key).set(d)); },
      remove(key) { return enCola(key, () => col.doc(key).delete()); },
      async putPhoto(blob) {
        const a = await assets.upload(blob);
        const ref = 'a:' + a.id;
        idbPut('fotos', ref, blob).catch(() => {});
        return ref;
      },
      async delPhoto(ref) { try { await assets.delete(ref.slice(2)); } catch (e) { /* ya no existe */ } idbDel('fotos', ref).catch(() => {}); }
    };
  }
  const keyOf = (o) => (o.tipoDoc === 'perfil' ? 'perfil' : (o.tipoDoc === 'reporte' ? 'r-' : o.tipoDoc === 'obra' ? 'o-' : 'e-') + o.id);
  const conTiempo = (p, ms) => Promise.race([p, sleep(ms).then(() => { throw new Error('tiempo'); })]);

  // ---------- guardado en el teléfono primero, y en tu cuenta cuando hay señal ----------
  async function hybridStore(local) {
    let cloud = null;
    let cola = []; let sync = {};
    try { cola = (await idbGet('kv', '__cola')) || []; sync = (await idbGet('kv', '__sync')) || {}; } catch (e) { /* vacío */ }
    const meta = () => Promise.all([idbPut('kv', '__cola', cola), idbPut('kv', '__sync', sync)]).catch(() => {});
    let corriendo = false;
    const enCola = (op) => {
      if (window.RA_MODO === 'pwa') return;
      if (op.t === 'put' && cola.some((o, i) => o.t === 'put' && o.key === op.key && !(i === 0 && corriendo))) return;
      if (op.t === 'del') cola = cola.filter((o) => !(o.t === 'put' && o.key === op.key));
      cola.push(op);
    };
    const refsLocales = (o) => {
      const out = [];
      if (o.tipoDoc === 'reporte') (o.hallazgos || []).forEach((h) => (h.fotos || []).forEach((f) => { [f.orig, f.marcada].forEach((r) => { if (r && r.startsWith('l:')) out.push(r); }); }));
      if (o.tipoDoc === 'empresa' && o.logo && o.logo.ref && o.logo.ref.startsWith('l:')) out.push(o.logo.ref);
      return out;
    };
    const cambiarRef = (o, a, b) => {
      if (o.tipoDoc === 'reporte') (o.hallazgos || []).forEach((h) => (h.fotos || []).forEach((f) => { if (f.orig === a) f.orig = b; if (f.marcada === a) f.marcada = b; }));
      if (o.tipoDoc === 'empresa' && o.logo && o.logo.ref === a) o.logo.ref = b;
    };
    async function subirFotos(key, obj) {
      for (const ref of refsLocales(obj)) {
        const blob = await idbGet('fotos', ref);
        if (!blob) continue;
        const nuevo = await conTiempo(cloud.putPhoto(blob), 90000);
        S.blobs.set(nuevo, blob); if (S.urls.has(ref)) S.urls.set(nuevo, S.urls.get(ref));
        [S.reps, S.obras, S.empGuardadas].forEach((arr) => arr.forEach((o) => cambiarRef(o, ref, nuevo)));
        const ultimo = await idbGet('kv', key);
        if (ultimo) { cambiarRef(ultimo, ref, nuevo); await idbPut('kv', key, ultimo); }
        idbDel('fotos', ref).catch(() => {});
      }
    }
    async function ejecutar(op) {
      if (op.t === 'put') {
        let obj = await idbGet('kv', op.key);
        if (!obj) return;
        await subirFotos(op.key, obj);
        obj = await idbGet('kv', op.key);
        if (!obj) return;
        await conTiempo(cloud.put(op.key, obj), 20000);
        sync[op.key] = obj.actualizado || '1';
        const ultimo = await idbGet('kv', op.key);
        if (ultimo && (ultimo.actualizado || '') !== (obj.actualizado || '') && !cola.slice(1).some((o) => o.t === 'put' && o.key === op.key)) cola.push({ t: 'put', key: op.key });
      } else if (op.t === 'del') {
        await conTiempo(cloud.remove(op.key), 20000); delete sync[op.key];
      } else if (op.t === 'delfoto') {
        await conTiempo(cloud.delPhoto(op.ref), 20000);
      }
    }
    async function procesar() {
      if (!cloud || corriendo || !cola.length) { pintarEstado(); return; }
      corriendo = true; pintarEstado();
      try {
        while (cola.length) {
          try { await ejecutar(cola[0]); } catch (e) { console.warn('sin señal, se reintenta', e); break; }
          cola.shift(); await meta();
        }
      } finally { corriendo = false; pintarEstado(); }
    }
    async function bajar() {
      if (!cloud) return [];
      const docs = await cloud.all();
      let perfilNube = null; try { perfilNube = await cloud.perfil(); } catch (e) { perfilNube = null; }
      if (perfilNube && perfilNube.actualizado) docs.push(Object.assign({ tipoDoc: 'perfil' }, perfilNube));
      const cambios = [];
      const pend = new Set(cola.filter((o) => o.t === 'put' || o.t === 'del').map((o) => o.key));
      const enNube = new Set();
      for (const d of docs) {
        const key = keyOf(d); enNube.add(key);
        if (pend.has(key)) continue;
        const L = await idbGet('kv', key);
        if (!L || (d.actualizado || '') > (L.actualizado || '')) { await idbPut('kv', key, d); sync[key] = d.actualizado || '1'; cambios.push({ key, doc: d }); }
        else if ((L.actualizado || '') > (d.actualizado || '')) enCola({ t: 'put', key });
        else sync[key] = d.actualizado || '1';
      }
      const locales = (await idbAll('kv')).filter((x) => x && (TIPOS_DOC.includes(x.tipoDoc)));
      for (const L of locales) {
        const key = keyOf(L);
        if (enNube.has(key) || pend.has(key)) continue;
        if (sync[key]) { await idbDel('kv', key); delete sync[key]; cambios.push({ key, borrado: true, doc: L }); }
        else enCola({ t: 'put', key });
      }
      await meta();
      return cambios;
    }
    const st = {
      kind: 'hibrido',
      cloudListo: false,
      pendientes: () => cola.length,
      enLinea: () => !!cloud,
      subiendo: () => corriendo,
      async all() { return local.all(); },
      async perfil() { return local.perfil(); },
      async put(key, obj) { await local.put(key, obj); enCola({ t: 'put', key }); await meta(); procesar(); },
      async remove(key) { await local.remove(key); enCola({ t: 'del', key }); await meta(); procesar(); },
      async putPhoto(blob) { return local.putPhoto(blob); },
      async delPhoto(ref) {
        if (!ref) return;
        if (ref.startsWith('l:')) { await local.delPhoto(ref); return; }
        idbDel('fotos', ref).catch(() => {});
        enCola({ t: 'delfoto', ref }); await meta(); procesar();
      },
      async conectar(c) { cloud = c; st.cloudListo = true; const cambios = await bajar(); procesar(); return cambios; },
      async resincronizar() { if (!cloud) return []; const cambios = await bajar().catch(() => []); procesar(); return cambios; },
      procesar
    };
    return st;
  }
  function pintarEstado() {
    const el = $('estado'); if (!el || !S.store) return;
    el.textContent = textoEstado() + (S.obras.length ? ' · ' + S.obras.length + (S.obras.length === 1 ? ' obra' : ' obras') : '');
  }
  function textoEstado() {
    const st = S.store;
    if (st.kind === 'hibrido' && window.RA_MODO === 'pwa') return 'Guardado en este teléfono';
    if (st.kind === 'hibrido') {
      const n = st.pendientes();
      if (!st.enLinea()) return S.buscandoNube ? 'Guardado en el teléfono · conectando con tu cuenta…' : 'Guardado en el teléfono · sin conexión con tu cuenta';
      if (n) return st.subiendo() ? 'Guardado en el teléfono · subiendo ' + n + (n === 1 ? ' cambio' : ' cambios') + '…' : 'Guardado en el teléfono · ' + n + (n === 1 ? ' cambio' : ' cambios') + ' por subir cuando haya señal';
      return 'Guardado en el teléfono y en tu cuenta';
    }
    return st.kind === 'nube' ? 'Guardado en tu cuenta de Claude' : st.kind === 'local' ? 'Guardado solo en este dispositivo' : 'Sin guardado: revisa tu conexión';
  }
  function aplicarCambios(cambios) {
    if (!cambios.length) return;
    const arr = { reporte: 'reps', obra: 'obras', empresa: 'empGuardadas' };
    for (const c of cambios) {
      if (c.doc.tipoDoc === 'perfil') { if (!c.borrado) S.perfil = clone(c.doc); continue; }
      const k = arr[c.doc.tipoDoc]; if (!k) continue;
      const i = S[k].findIndex((o) => o.id === c.doc.id);
      if (c.borrado) { if (i >= 0) S[k].splice(i, 1); continue; }
      if (i >= 0) { const o = S[k][i]; Object.keys(o).forEach((x) => delete o[x]); Object.assign(o, clone(c.doc)); } else S[k].push(clone(c.doc));
    }
    migrar();
    if (['lista', 'obra', 'ajustes'].includes(S.view)) go(S.view, { keepScroll: true });
  }

  // ---------- fotos ----------
  async function getBlob(ref) {
    if (!ref) return null;
    if (S.blobs.has(ref)) return S.blobs.get(ref);
    if (ref === 'builtin:ra') {
      try { const r = await fetch('logo.png'); if (r.ok) { const b = await r.blob(); S.blobs.set(ref, b); return b; } } catch (e) { /* canvas */ }
      try { const b = await imgABlob('logo.png', 'image/png'); S.blobs.set(ref, b); return b; } catch (e) { return null; }
    }
    try { const b = await idbGet('fotos', ref); if (b) { S.blobs.set(ref, b); return b; } } catch (e) { /* sin caché */ }
    if (ref.startsWith('a:')) {
      const url = '/_blob/' + ref.slice(2);
      try { const r = await fetch(url); if (r.ok) { const b = await r.blob(); S.blobs.set(ref, b); idbPut('fotos', ref, b).catch(() => {}); return b; } } catch (e) { /* probar con imagen */ }
      try { const b = await imgABlob(url, 'image/jpeg', true); if (b) { S.blobs.set(ref, b); return b; } } catch (e) { /* sin acceso */ }
    }
    return null;
  }
  async function imgABlob(url, tipo, cors) {
    const im = await loadImg(url, cors);
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
    c.getContext('2d').drawImage(im, 0, 0);
    return new Promise((r) => c.toBlob(r, tipo, 0.9));
  }
  async function photoURL(ref) {
    if (!ref) return '';
    if (ref === 'builtin:ra') return 'logo.png';
    if (S.urls.has(ref)) return S.urls.get(ref);
    let u = '';
    if (ref.startsWith('a:')) u = '/_blob/' + ref.slice(2);
    else { const b = await getBlob(ref); if (b) u = URL.createObjectURL(b); }
    if (u) S.urls.set(ref, u);
    return u;
  }
  function hydrate(root) {
    root.querySelectorAll('img[data-ref]').forEach(async (im) => { const u = await photoURL(im.dataset.ref); if (u) im.src = u; });
  }
  function loadImg(src, cors) {
    return new Promise((res, rej) => { const im = new Image(); if (cors) im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => rej(new Error('img')); im.src = src; });
  }
  async function prepImagen(file, max, tipo, q) {
    const url = URL.createObjectURL(file);
    try {
      const im = await loadImg(url);
      const s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
      const w = Math.round(im.naturalWidth * s), h = Math.round(im.naturalHeight * s);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(im, 0, 0, w, h);
      const blob = await new Promise((r) => c.toBlob(r, tipo, q));
      return { blob, w, h };
    } finally { URL.revokeObjectURL(url); }
  }
  const fotoRef = (f) => f && (f.marcada || f.orig);

  // ---------- datos ----------
  const obra = (id = S.obraId) => S.obras.find((o) => o.id === id);
  const rep = () => S.reps.find((r) => r.id === S.repId);
  const hal = () => { const r = rep(); return r && r.hallazgos.find((h) => h.id === S.halId); };
  const empresas = () => {
    const saved = new Map(S.empGuardadas.map((e) => [e.id, e]));
    const out = DEF_EMP.map((d) => (saved.has(d.id) ? Object.assign({}, d, saved.get(d.id)) : d));
    S.empGuardadas.forEach((e) => { if (!DEF_EMP.some((d) => d.id === e.id)) out.push(e); });
    return out.filter((e) => !e.borrado);
  };
  const empresa = (id) => empresas().find((e) => e.id === id) || null;
  const nombreObra = (r) => { const o = obra(r.obraId); return (o && o.nombre) || r.obra || ''; };
  const repsDe = (oid) => S.reps.filter((r) => r.obraId === oid);
  const timers = new Map();
  function guardarDoc(o, inmediato) {
    o.actualizado = nowISO();
    const key = keyOf(o);
    clearTimeout(timers.get(key));
    const go = () => S.store.put(key, o).catch((e) => { console.error(e); toast('No se pudo guardar. Revisa tu conexión.'); });
    if (inmediato) return go();
    timers.set(key, setTimeout(go, 700));
    return Promise.resolve();
  }
  const guardar = guardarDoc;
  function folio(fecha) {
    const base = 'INS-' + fecha.replace(/-/g, '');
    const n = S.reps.filter((r) => (r.folio || '').startsWith(base)).length + 1;
    return base + '-' + pad(n);
  }
  function migrar() {
    const cambios = [];
    // fotos: de una a varias
    S.reps.forEach((r) => {
      let c = false;
      (r.hallazgos || []).forEach((h) => {
        if (!h.fotos) { h.fotos = h.foto ? [Object.assign({ id: rid(), marcas: h.marcas || [], hora: '' }, h.foto)] : []; delete h.foto; delete h.marcas; c = true; }
      });
      if (r.nombre == null) { r.nombre = 'Visita ' + fechaCorta(r.fecha); c = true; }
      if (c) cambios.push(r);
    });
    // obras: agrupar reportes sueltos por nombre de obra
    S.reps.filter((r) => !r.obraId || !obra(r.obraId)).forEach((r) => {
      const nom = (r.obra || '').trim();
      let o = S.obras.find((x) => (x.nombre || '').trim().toLowerCase() === nom.toLowerCase() && nom);
      if (!o) {
        o = { tipoDoc: 'obra', id: rid(), nombre: nom || 'Obra sin nombre', empresaId: r.empresaId || 'ra', cliente: r.cliente || '', direccion: '', creado: nowISO() };
        S.obras.push(o); cambios.push(o);
      }
      r.obraId = o.id; r.empresaId = r.empresaId || o.empresaId;
      if (!cambios.includes(r)) cambios.push(r);
    });
    S.obras.forEach((o) => {
      const rs = repsDe(o.id).sort((a, b) => (a.creado || '').localeCompare(b.creado || ''));
      rs.forEach((r, i) => { if (!r.numero) { r.numero = i + 1; if (!cambios.includes(r)) cambios.push(r); } });
    });
    cambios.forEach((o) => guardarDoc(o, true));
  }

  // ---------- navegación ----------
  const VISTAS = { lista: 'vLista', obra: 'vObra', reporte: 'vReporte', hallazgo: 'vHallazgo', ajustes: 'vAjustes', empresa: 'vEmpresa' };
  function go(view, opts = {}) {
    if (S.dictOn) stopDict();
    ['obraId', 'repId', 'halId', 'empId'].forEach((k) => { if (opts[k] !== undefined) S[k] = opts[k]; });
    if (view === 'obra' && !obra()) view = 'lista';
    if (view === 'reporte' && !rep()) view = obra() ? 'obra' : 'lista';
    if (view === 'hallazgo' && !hal()) view = rep() ? 'reporte' : 'lista';
    if (view === 'empresa' && !empresa(S.empId)) view = 'ajustes';
    S.view = view;
    Object.values(VISTAS).forEach((v) => $(v).classList.remove('on'));
    $(VISTAS[view]).classList.add('on');
    ({ lista: renderLista, obra: renderObra, reporte: renderReporte, hallazgo: renderHallazgo, ajustes: renderAjustes, empresa: renderEmpresa })[view]();
    if (!opts.keepScroll) window.scrollTo(0, 0);
    snapshot();
  }
  function snapshot() { try { window.claude && window.claude.hot && window.claude.hot.snapshot(() => ({ view: S.view, obraId: S.obraId, repId: S.repId, halId: S.halId, empId: S.empId })); } catch (e) { /* sin hot */ } }
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
  function bottom(html) { const b = $('bottom'); if (!html) { b.classList.remove('on'); return; } $('bottomIn').innerHTML = html; b.classList.add('on'); }
  const pillsSev = (hs) => {
    const cnt = {}; hs.forEach((x) => { if (x.severidad && x.estado !== 'corregido') cnt[x.severidad] = (cnt[x.severidad] || 0) + 1; });
    return ['Crítica', 'Alta', 'Media', 'Baja'].filter((s) => cnt[s]).map((s) => '<span class="pill" style="background:' + SEVC[s] + '">' + cnt[s] + ' ' + s + '</span>').join('');
  };
  const primeraFoto = (rs) => { for (const r of rs) for (const h of r.hallazgos || []) if (h.fotos && h.fotos[0]) return fotoRef(h.fotos[0]); return null; };

  // ---------- inicio: obras ----------
  function renderLista() {
    bottom('');
    $('heroSub').textContent = S.perfil.inspector ? S.perfil.inspector : 'Tus obras';
    const q = $('q').value.trim().toLowerCase();
    const ultima = (o) => repsDe(o.id).reduce((m, r) => (r.fecha > m ? r.fecha : m), o.creado ? o.creado.slice(0, 10) : '');
    const obras = S.obras.slice().sort((a, b) => ultima(b).localeCompare(ultima(a)))
      .filter((o) => { const e = empresa(o.empresaId); return !q || [o.nombre, o.cliente, e && e.nombre].join(' ').toLowerCase().includes(q); });
    const el = $('lista');
    pintarEstado();
    if (!S.obras.length && S.buscandoNube) { el.innerHTML = '<div class="empty"><div class="spin" style="border-color:var(--line);border-top-color:var(--green)"></div>Buscando tus obras en tu cuenta…</div>'; return; }
    if (!S.obras.length) {
      el.innerHTML = '<div class="empty"><div style="width:72px;height:72px;margin:0 auto 10px;color:var(--green2)">' + ICON.obra + '</div><div><b>Empieza por crear una obra</b></div><div>Cada obra guarda sus reportes y la empresa con la que salen tus PDF.</div></div>';
      return;
    }
    if (!obras.length) { el.innerHTML = '<div class="empty">No encontré obras con “' + esc(q) + '”.</div>'; return; }
    el.innerHTML = obras.map((o) => {
      const rs = repsDe(o.id).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
      const f = primeraFoto(rs); const e = empresa(o.empresaId);
      const hs = rs.flatMap((r) => r.hallazgos || []);
      return '<button class="rcard" data-obra="' + esc(o.id) + '">' +
        (f ? '<img class="th" alt="" data-ref="' + esc(f) + '">' : '<div class="th" style="display:grid;place-items:center;color:var(--green2)"><div style="width:30px">' + ICON.obra + '</div></div>') +
        '<div><b>' + esc(o.nombre || 'Obra sin nombre') + '</b><small>' + esc([e && e.nombre, o.cliente].filter(Boolean).join(' · ')) + '</small>' +
        '<div class="pills"><span class="pill o">' + rs.length + (rs.length === 1 ? ' reporte' : ' reportes') + '</span>' +
        (rs[0] ? '<span class="pill o">Último: ' + esc(fechaCorta(rs[0].fecha)) + '</span>' : '') + pillsSev(hs) + '</div></div></button>';
    }).join('');
    el.querySelectorAll('[data-obra]').forEach((b) => { b.onclick = () => go('obra', { obraId: b.dataset.obra }); });
    hydrate(el);
  }
  $('q').addEventListener('input', renderLista);
  $('bAjustes').onclick = () => go('ajustes');
  $('bNuevo').onclick = () => {
    const ult = S.obras.slice().sort((a, b) => (b.creado || '').localeCompare(a.creado || ''))[0];
    const o = { tipoDoc: 'obra', id: rid(), nombre: '', empresaId: ult ? ult.empresaId : DEF_EMP[0].id, cliente: '', direccion: '', creado: nowISO() };
    S.obras.push(o); guardarDoc(o, true);
    go('obra', { obraId: o.id });
    setTimeout(() => { const i = document.querySelector('#oBody [data-k=nombre]'); if (i) i.focus(); }, 80);
  };

  // ---------- obra ----------
  function selEmpresa(k, val) {
    return '<label class="f"><span>Empresa (nombre y logo del PDF)</span><select data-k="' + k + '">' +
      empresas().map((e) => '<option value="' + esc(e.id) + '"' + (e.id === val ? ' selected' : '') + '>' + esc(e.nombre) + '</option>').join('') + '</select></label>';
  }
  function renderObra() {
    const o = obra();
    const rs = repsDe(o.id).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '') || (b.numero || 0) - (a.numero || 0));
    $('oTitulo').textContent = o.nombre || 'Nueva obra';
    const nueva = !o.nombre;
    $('oBody').innerHTML =
      '<details class="oinfo"' + (nueva ? ' open' : '') + '><summary>Datos de la obra</summary><div style="margin-top:6px">' +
      '<label class="f"><span>Nombre de la obra</span><input data-k="nombre" value="' + esc(o.nombre) + '" placeholder="Ej. Espacio Marina y Golf"></label>' +
      selEmpresa('empresaId', o.empresaId) +
      '<label class="f"><span>Cliente</span><input data-k="cliente" value="' + esc(o.cliente) + '"></label>' +
      '<label class="f"><span>Dirección o referencia</span><input data-k="direccion" value="' + esc(o.direccion) + '"></label>' +
      '<p class="hint">La empresa se usa en cada reporte nuevo de esta obra. Las empresas y sus logos se editan en Ajustes.</p>' +
      '<div class="row"><button class="btn del" id="bDelO">Eliminar obra</button></div></div></details>' +
      '<div class="sec">Reportes (' + rs.length + ')</div><div class="cards" id="oReps">' +
      (rs.length ? rs.map((r) => {
        const hs = r.hallazgos || []; const f = primeraFoto([r]);
        return '<button class="rcard" data-rep="' + esc(r.id) + '">' + (f ? '<img class="th" alt="" data-ref="' + esc(f) + '">' : '<div class="th"></div>') +
          '<div><b>' + esc(r.nombre || 'Reporte') + '</b><small>N.º ' + esc(r.numero || '') + ' · ' + esc(fechaCorta(r.fecha)) + (r.ubicacion ? ' · ' + esc(r.ubicacion) : '') + '</small>' +
          '<div class="pills"><span class="pill o">' + hs.length + (hs.length === 1 ? ' hallazgo' : ' hallazgos') + '</span>' + pillsSev(hs) +
          (r.estado === 'final' ? '<span class="pill" style="background:var(--dark)">Final</span>' : '<span class="pill o">Borrador</span>') + '</div></div></button>';
      }).join('') : '<div class="empty" style="padding:24px 10px">Todavía no hay reportes en esta obra.</div>') + '</div>';
    const body = $('oBody');
    body.querySelectorAll('[data-k]').forEach((inp) => inp.addEventListener(inp.tagName === 'SELECT' ? 'change' : 'input', () => {
      o[inp.dataset.k] = inp.value;
      if (inp.dataset.k === 'nombre') {
        $('oTitulo').textContent = o.nombre || 'Nueva obra';
        repsDe(o.id).forEach((r) => { r.obra = o.nombre; guardar(r); });
      }
      guardarDoc(o);
    }));
    body.querySelectorAll('[data-rep]').forEach((b) => { b.onclick = () => go('reporte', { repId: b.dataset.rep }); });
    $('bDelO').onclick = async () => {
      const n = rs.length;
      const ok = await dialog({ titulo: '¿Eliminar esta obra?', texto: n ? 'Se borran también sus ' + n + ' reportes con todas sus fotos. No se puede deshacer.' : 'No tiene reportes.', ok: 'Eliminar', peligro: true });
      if (!ok) return;
      for (const r of rs) await borrarReporte(r);
      clearTimeout(timers.get(keyOf(o)));
      S.obras = S.obras.filter((x) => x.id !== o.id);
      await S.store.remove(keyOf(o)).catch(() => {});
      go('lista'); toast('Obra eliminada.');
    };
    hydrate(body);
    bottom('<button class="btn pri" id="bbNuevoR">' + ICON.plus + 'Nuevo reporte</button>');
    $('bbNuevoR').onclick = () => nuevoReporte(o);
  }
  function nuevoReporte(o) {
    const f = hoy();
    const rs = repsDe(o.id);
    const ult = rs.slice().sort((a, b) => (b.creado || '').localeCompare(a.creado || ''))[0];
    const r = {
      tipoDoc: 'reporte', version: 2, id: rid(), obraId: o.id, obra: o.nombre, folio: folio(f),
      numero: rs.reduce((m, x) => Math.max(m, x.numero || 0), 0) + 1, nombre: 'Visita ' + fechaCorta(f),
      empresaId: o.empresaId, ubicacion: '', areaId: null, fecha: f, inspector: S.perfil.inspector || '', cliente: o.cliente || '',
      tipo: ult ? ult.tipo : TIPOS[0], recibe: '', estado: 'borrador', resumen: '', recomendaciones: [], hallazgos: [], creado: nowISO()
    };
    S.reps.push(r); guardar(r, true);
    go('reporte', { repId: r.id });
  }
  async function borrarReporte(r) {
    clearTimeout(timers.get(keyOf(r)));
    S.reps = S.reps.filter((x) => x.id !== r.id);
    await S.store.remove(keyOf(r)).catch(() => {});
    r.hallazgos.forEach((x) => fotosDe(x).forEach((f) => S.store.delPhoto(f)));
  }
  const fotosDe = (h) => (h.fotos || []).flatMap((f) => [f.orig, f.marcada].filter(Boolean));

  // ---------- reporte ----------
  function campo(id, label, val, attrs = '') { return '<label class="f"><span>' + esc(label) + '</span><input data-k="' + id + '" value="' + esc(val) + '" ' + attrs + '></label>'; }
  function nombreArchivo(r) {
    const base = [r.nombre || 'Reporte', nombreObra(r)].filter(Boolean).join(' - ');
    return base.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 150) + '.pdf';
  }
  function renderReporte() {
    const r = rep();
    $('rTitulo').textContent = r.nombre || 'Reporte';
    S.obraId = r.obraId;
    const h = r.hallazgos;
    $('rBody').innerHTML =
      '<div class="sec">' + esc(nombreObra(r)) + ' · Reporte N.º ' + esc(r.numero || '') + '</div><div class="box">' +
      campo('nombre', 'Nombre del reporte (también es el nombre del PDF)', r.nombre, 'placeholder="Ej. Visita 26 nov 2026"') +
      '<p class="hint" id="nomArch" style="margin:0 0 8px">Archivo: ' + esc(nombreArchivo(r)) + '</p>' +
      selEmpresa('empresaId', r.empresaId) +
      campo('ubicacion', 'Ubicación o área revisada', r.ubicacion, 'placeholder="Ej. Torre A, escaleras"') +
      '<div class="two">' + campo('fecha', 'Fecha', r.fecha, 'type="date"') + campo('inspector', 'Elaborado por', r.inspector) + '</div>' +
      '<div class="two">' + campo('cliente', 'Cliente', r.cliente) + campo('recibe', 'Recibe (nombre)', r.recibe) + '</div>' +
      campo('tipo', 'Tipo de inspección', r.tipo, 'list="dlTipos"') +
      '</div><datalist id="dlTipos">' + TIPOS.map((o) => '<option value="' + esc(o) + '">').join('') + '</datalist>' +
      '<div class="sec">Hallazgos (' + h.length + ')</div><div id="hList">' +
      h.map((x, i) => '<div class="hcard" style="border-left-color:' + (SEVC[x.severidad] || 'var(--line)') + '">' +
        '<div class="n">' + (i + 1) + '</div>' +
        (x.fotos && x.fotos[0] ? '<img alt="" data-ref="' + esc(fotoRef(x.fotos[0])) + '">' : '<div class="ph"></div>') +
        '<button data-hal="' + esc(x.id) + '" style="all:unset;cursor:pointer;display:block"><b>' + esc(x.titulo || x.nota || 'Sin título') + '</b><small>' +
        esc([x.severidad || 'Sin severidad', x.ubicacion, (x.fotos || []).length > 1 ? x.fotos.length + ' fotos' : '', x.estado === 'corregido' ? 'Corregido' : ''].filter(Boolean).join(' · ')) + '</small></button>' +
        '<div class="mv"><button data-up="' + i + '" aria-label="Subir">▲</button><button data-dn="' + i + '" aria-label="Bajar">▼</button></div></div>').join('') +
      '</div><button class="addh" id="bAddH">+ Agregar hallazgo</button>' +
      (S.ai ? '<button class="btn ai" id="bIATodo" style="width:100%;min-height:52px;margin-top:10px;font-size:17px">' + ICON.ai + 'Redactar todo con IA</button><p class="hint">Escribe títulos, descripciones, severidad, recomendaciones y el resumen con lo que dictaste y tus fotos.</p>' : '') +
      '<div class="sec">Resumen ejecutivo</div><div class="box">' +
      '<label class="f"><span>Resumen</span><textarea data-k="resumen" rows="4" placeholder="Lo general de la visita">' + esc(r.resumen) + '</textarea></label>' +
      '<label class="f"><span>Recomendaciones generales (una por renglón)</span><textarea data-k="recomendaciones" rows="3">' + esc((r.recomendaciones || []).join('\n')) + '</textarea></label></div>' +
      '<div class="row">' + (S.ai ? '<button class="btn ai" id="bResAI">' + ICON.ai + 'Redactar resumen con IA</button>' : '') +
      '<button class="btn" id="bResAuto">' + ICON.tpl + 'Resumen automático</button></div>' +
      '<div class="sec">Estado</div><div class="seg" id="segEstado">' +
      ['borrador', 'final'].map((v) => '<button data-v="' + v + '" class="' + (r.estado === v ? 'on' : '') + '">' + (v === 'final' ? 'Final' : 'Borrador') + '</button>').join('') + '</div>' +
      '<div class="row" style="margin-top:28px"><button class="btn" id="bDup">Nuevo reporte con estos datos</button><button class="btn del" id="bDelR">Eliminar reporte</button></div>';
    const body = $('rBody');
    body.querySelectorAll('[data-k]').forEach((inp) => inp.addEventListener(inp.tagName === 'SELECT' ? 'change' : 'input', () => {
      const k = inp.dataset.k;
      r[k] = k === 'recomendaciones' ? inp.value.split('\n').map((s) => s.trim()).filter(Boolean) : inp.value;
      if (k === 'nombre') { $('rTitulo').textContent = r.nombre || 'Reporte'; $('nomArch').textContent = 'Archivo: ' + nombreArchivo(r); }
      guardar(r);
    }));
    body.querySelectorAll('[data-hal]').forEach((b) => { b.onclick = () => go('hallazgo', { halId: b.dataset.hal }); });
    const mover = (i, d) => { const j = i + d; if (j < 0 || j >= h.length) return; [h[i], h[j]] = [h[j], h[i]]; guardar(r); go('reporte', { keepScroll: true }); };
    body.querySelectorAll('[data-up]').forEach((b) => { b.onclick = () => mover(+b.dataset.up, -1); });
    body.querySelectorAll('[data-dn]').forEach((b) => { b.onclick = () => mover(+b.dataset.dn, 1); });
    $('bAddH').onclick = nuevoHallazgo;
    $('segEstado').querySelectorAll('button').forEach((b) => { b.onclick = () => { r.estado = b.dataset.v; guardar(r); $('segEstado').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); }; });
    if ($('bResAI')) $('bResAI').onclick = () => resumenIA(r);
    if ($('bIATodo')) $('bIATodo').onclick = () => iaTodo(r);
    $('bResAuto').onclick = () => {
      r.resumen = resumenAuto(r);
      if (!(r.recomendaciones || []).length) r.recomendaciones = [...new Set(r.hallazgos.filter((x) => x.estado !== 'corregido').map((x) => x.recomendacion).filter(Boolean))].slice(0, 5);
      guardar(r); go('reporte', { keepScroll: true }); toast('Listo. Puedes corregir el texto a tu gusto.');
    };
    $('bDup').onclick = () => { const o = obra(r.obraId); if (o) { nuevoReporte(o); const n = rep(); Object.assign(n, { ubicacion: r.ubicacion, recibe: r.recibe, tipo: r.tipo, empresaId: r.empresaId }); guardar(n, true); renderReporte(); toast('Nuevo reporte con los mismos datos.'); } };
    $('bDelR').onclick = async () => {
      const ok = await dialog({ titulo: '¿Eliminar este reporte?', texto: 'Se borran sus ' + h.length + ' hallazgos y sus fotos. No se puede deshacer.', ok: 'Eliminar', peligro: true });
      if (!ok) return;
      await borrarReporte(r);
      go('obra'); toast('Reporte eliminado.');
    };
    hydrate(body);
    bottom('<button class="btn" id="bbAdd">' + ICON.plus + 'Hallazgo</button><button class="btn pri" id="bbPdf">' + ICON.pdf + 'Generar PDF</button>');
    $('bbAdd').onclick = nuevoHallazgo;
    $('bbPdf').onclick = () => generarPdf(r);
  }
  function resumenAuto(r) {
    const h = r.hallazgos; const c = {}; h.forEach((x) => { if (x.severidad) c[x.severidad] = (c[x.severidad] || 0) + 1; });
    const partes = ['Crítica', 'Alta', 'Media', 'Baja'].filter((s) => c[s]).map((s) => c[s] + ' de severidad ' + s.toLowerCase());
    const ab = h.filter((x) => x.estado !== 'corregido').length;
    let t = 'Se realizó la ' + (r.tipo || 'inspección').toLowerCase() + (r.ubicacion ? ' en ' + r.ubicacion : '') + (nombreObra(r) ? ', obra ' + nombreObra(r) : '') + ', el ' + RAPdf.fechaLarga(r.fecha) + '. ';
    t += (h.length === 1 ? 'Se registró 1 hallazgo' : 'Se registraron ' + h.length + ' hallazgos') + (partes.length ? ': ' + partes.join(', ') : '') + '. ';
    t += ab ? (ab === 1 ? 'Queda 1' : 'Quedan ' + ab) + ' por corregir' + (c['Crítica'] || c['Alta'] ? ', con prioridad en los de severidad crítica y alta.' : '.') : 'Todos los hallazgos están corregidos.';
    return t;
  }
  function nuevoHallazgo() {
    const r = rep();
    const prev = r.hallazgos[r.hallazgos.length - 1];
    const x = { id: rid(), titulo: '', nota: '', descripcion: '', severidad: 'Media', recomendacion: '', categoria: prev ? prev.categoria : 'Tablaroca', ubicacion: '', responsable: prev ? prev.responsable || '' : '', estado: 'abierto', fotos: [], creado: nowISO() };
    r.hallazgos.push(x); guardar(r, true);
    go('hallazgo', { halId: x.id });
  }

  // ---------- hallazgo ----------
  function renderHallazgo() {
    const r = rep(), x = hal();
    const n = r.hallazgos.indexOf(x) + 1;
    $('hTitulo').textContent = 'Hallazgo ' + n + ' de ' + r.hallazgos.length;
    const segs = (k, vals, labels) => '<div class="seg" data-seg="' + k + '">' + vals.map((v, i) => '<button data-v="' + esc(v) + '" class="' + (x[k] === v ? 'on' : '') + '">' + esc(labels ? labels[i] : v) + '</button>').join('') + '</div>';
    const fotos = x.fotos || [];
    $('hBody').innerHTML =
      (fotos.length ? '<div class="photo"><img alt="Foto principal" data-ref="' + esc(fotoRef(fotos[0])) + '"><div class="bar"><button class="btn" data-marcar="0">' + ICON.pen + 'Marcar</button>' + (fotos.length > 1 ? '' : '<button class="btn" data-quitar="0">Quitar</button>') + '</div></div>' +
        (fotos.length > 1 ? '<div class="thumbs">' + fotos.slice(1).map((f, i) => '<div class="tb"><img alt="Foto ' + (i + 2) + '" data-ref="' + esc(fotoRef(f)) + '" data-marcar="' + (i + 1) + '"><div class="tbb"><button data-princ="' + (i + 1) + '" aria-label="Hacer principal">★</button><button data-quitar="' + (i + 1) + '" aria-label="Quitar foto">✕</button></div></div>').join('') + '</div>' : '') +
        '<div class="pick sm"><label>' + ICON.cam + 'Otra foto<input type="file" accept="image/*" capture="environment" id="fCam"></label><label class="alt">' + ICON.gal + 'De la galería<input type="file" accept="image/*" multiple id="fGal"></label></div>' +
        (fotos.length > 1 ? '<p class="hint">Toca una foto chica para marcarla. ★ la pone como principal.</p>' : '')
        : '<div class="pick"><label>' + ICON.cam + 'Tomar foto<input type="file" accept="image/*" capture="environment" id="fCam"></label><label class="alt">' + ICON.gal + 'Elegir de la galería<input type="file" accept="image/*" multiple id="fGal"></label></div>') +
      '<div class="sec">Nota de campo</div><div class="box"><label class="f"><span>Qué viste (escribe o dicta)</span><textarea data-k="nota" id="tNota" rows="3" placeholder="Ej. en la escalera del nivel A4 falta cerrar el muro con tablaroca, son como 2.75 de alto">' + esc(x.nota) + '</textarea></label>' +
      (S.dict ? '<button class="mic" id="bMic" aria-label="Dictar nota">' + ICON.mic + '</button>' : '') + '</div>' +
      (S.dict ? '<p class="hint" id="dictHint"></p>' : '<p class="hint">Para dictar, toca el micrófono del teclado de tu iPhone. Di todo lo que ves, como te salga.</p>') +
      '<div class="box" style="margin-top:10px"><label class="f"><span>Ubicación exacta</span><input data-k="ubicacion" value="' + esc(x.ubicacion) + '" placeholder="Ej. Escaleras, nivel A4"></label>' +
      '<label class="f"><span>Responsable de corregir</span><input data-k="responsable" value="' + esc(x.responsable || '') + '" placeholder="Ej. Cuadrilla de tablaroca"></label>' +
      '<label class="f"><span>Categoría</span><select data-k="categoria">' + CATS.map((c) => '<option' + (x.categoria === c ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></label></div>' +
      '<div class="sec">Severidad</div>' + segs('severidad', SEVS) +
      '<div class="sec">Estado</div>' + segs('estado', ['abierto', 'corregido'], ['Abierto', 'Corregido']) +
      '<div class="row" style="margin-top:18px">' + (S.ai ? '<button class="btn ai" id="bAI">' + ICON.ai + 'Redactar con IA</button>' : '') +
      '<button class="btn" id="bTpl">' + ICON.tpl + 'Usar plantilla</button></div>' +
      (S.ai ? '<p class="hint">La IA lee lo que dictaste y tus fotos, y llena título, descripción, severidad, recomendación y ubicación. También puedes redactar todos los hallazgos de una vez desde el reporte.</p>' : '') +
      '<div class="sec">Lo que sale en el reporte</div><div class="box">' +
      '<label class="f"><span>Título</span><input data-k="titulo" value="' + esc(x.titulo) + '" placeholder="Ej. Escaleras nivel A4"></label>' +
      '<label class="f"><span>Descripción</span><textarea data-k="descripcion" rows="4">' + esc(x.descripcion) + '</textarea></label>' +
      '<label class="f"><span>Recomendación</span><textarea data-k="recomendacion" rows="3">' + esc(x.recomendacion) + '</textarea></label></div>' +
      '<div class="row" style="margin-top:28px"><button class="btn del" id="bDelH">Eliminar hallazgo</button></div>';
    const body = $('hBody');
    body.querySelectorAll('[data-k]').forEach((inp) => {
      inp.addEventListener(inp.tagName === 'SELECT' ? 'change' : 'input', () => { x[inp.dataset.k] = inp.value; x.actualizado = nowISO(); guardar(r); });
    });
    body.querySelectorAll('[data-seg]').forEach((sg) => sg.querySelectorAll('button').forEach((b) => {
      b.onclick = () => { x[sg.dataset.seg] = b.dataset.v; guardar(r); sg.querySelectorAll('button').forEach((o) => o.classList.toggle('on', o === b)); };
    }));
    const onFiles = async (inp, marcar) => {
      const files = [...(inp.files || [])]; inp.value = '';
      if (!files.length) return;
      busy(true, files.length > 1 ? 'Guardando ' + files.length + ' fotos…' : 'Guardando la foto…');
      let err = 0;
      for (const file of files) {
        try {
          const p = await prepImagen(file, 1600, 'image/jpeg', 0.82);
          const ref = await S.store.putPhoto(p.blob);
          S.blobs.set(ref, p.blob);
          x.fotos.push({ id: rid(), orig: ref, marcada: null, w: p.w, h: p.h, marcas: [], hora: ahoraHora() });
        } catch (e) { console.error(e); err++; }
      }
      await guardar(r, true);
      busy(false);
      if (err) toast(err === files.length ? 'No se pudo guardar la foto. Intenta de nuevo.' : err + ' foto(s) no se pudieron guardar.');
      renderHallazgo();
      if (marcar && !err) abrirMarcas(x, x.fotos.length - 1);
    };
    if ($('fCam')) $('fCam').onchange = () => onFiles($('fCam'), true);
    if ($('fGal')) $('fGal').onchange = () => onFiles($('fGal'), $('fGal').files && $('fGal').files.length === 1);
    body.querySelectorAll('[data-marcar]').forEach((b) => { b.onclick = () => abrirMarcas(x, +b.dataset.marcar); });
    body.querySelectorAll('[data-princ]').forEach((b) => { b.onclick = () => { const i = +b.dataset.princ; const [f] = x.fotos.splice(i, 1); x.fotos.unshift(f); guardar(r, true); renderHallazgo(); }; });
    body.querySelectorAll('[data-quitar]').forEach((b) => {
      b.onclick = async () => {
        if (!(await dialog({ titulo: '¿Quitar esta foto?', texto: 'Se borra la foto y sus marcas.', ok: 'Quitar', peligro: true }))) return;
        const [f] = x.fotos.splice(+b.dataset.quitar, 1);
        guardar(r, true); [f.orig, f.marcada].filter(Boolean).forEach((ref) => S.store.delPhoto(ref)); renderHallazgo();
      };
    });
    if ($('bMic')) $('bMic').onclick = () => toggleDict($('tNota'));
    if ($('bAI')) $('bAI').onclick = () => redactarIA(r, x);
    $('bTpl').onclick = () => {
      const nota = (x.nota || '').trim();
      if (!x.titulo && nota) { const w = nota.split(/\s+/).slice(0, 7).join(' '); x.titulo = w.charAt(0).toUpperCase() + w.slice(1); }
      if (!x.descripcion && nota) x.descripcion = nota.charAt(0).toUpperCase() + nota.slice(1) + (/[.!?]$/.test(nota) ? '' : '.');
      x.recomendacion = x.recomendacion || RECS[x.categoria] || RECS.Otro;
      guardar(r); renderHallazgo(); toast('Plantilla aplicada. Ajusta lo que haga falta.');
    };
    $('bDelH').onclick = async () => {
      if (!(await dialog({ titulo: '¿Eliminar este hallazgo?', texto: 'Se borra con sus fotos. No se puede deshacer.', ok: 'Eliminar', peligro: true }))) return;
      r.hallazgos = r.hallazgos.filter((o) => o.id !== x.id);
      guardar(r, true); fotosDe(x).forEach((f) => S.store.delPhoto(f));
      go('reporte');
    };
    hydrate(body);
    bottom('<button class="btn" data-go="reporte">Volver al reporte</button><button class="btn pri" id="bbOtro">' + ICON.plus + 'Otro hallazgo</button>');
    $('bbOtro').onclick = nuevoHallazgo;
  }

  // ---------- dictado ----------
  function toggleDict(ta) {
    if (S.dictOn) { stopDict(); return; }
    S.dictTa = ta; S.dictBase = ta.value;
    let p;
    try { p = S.dict.start(); } catch (e) { p = Promise.reject(e); }
    S.dictOn = true; markMic();
    Promise.resolve(p).catch((e) => {
      S.dictOn = false; markMic();
      if (e && e.code === 'not_granted') { S.dict = null; toast('Sin permiso de micrófono. Usa el micrófono del teclado.'); renderHallazgo(); }
      else toast('No se pudo iniciar el dictado.');
    });
  }
  function stopDict() { S.dictOn = false; markMic(); if (S.dict) S.dict.stop().catch(() => {}); }
  function markMic() { const b = $('bMic'); if (b) b.classList.toggle('rec', !!S.dictOn); const h = $('dictHint'); if (h) h.textContent = S.dictOn ? 'Escuchando… toca el micrófono para terminar.' : ''; }
  function setupDict(d) {
    d.onPartial(({ text }) => { const ta = S.dictTa; if (!ta || !S.dictOn) return; ta.value = (S.dictBase ? S.dictBase + ' ' : '') + text; });
    d.onFinal(({ text }) => {
      const ta = S.dictTa; if (!ta) return;
      S.dictBase = (S.dictBase ? S.dictBase + ' ' : '') + text.trim();
      ta.value = S.dictBase; ta.dispatchEvent(new Event('input', { bubbles: true }));
    });
    d.onState(({ state }) => { if (state !== 'listening') { S.dictOn = false; markMic(); } });
  }


  // ---------- IA con tu propia clave (solo app instalable) ----------
  const MODELO_IA = 'claude-sonnet-5-6';
  async function leerClave() { try { return (await idbGet('kv', '__clave')) || ''; } catch (e) { return ''; } }
  function extraerJSON(t) {
    try { return JSON.parse(t); } catch (e) { /* buscar */ }
    const f = /```(?:json)?\s*([\s\S]*?)```/.exec(t); if (f) { try { return JSON.parse(f[1]); } catch (e) { /* sigue */ } }
    const a = t.search(/[{[]/), b = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
    if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch (e) { /* nada */ } }
    const err = new Error('json'); err.code = 'invalid_json'; throw err;
  }
  async function aBase64(blob) { return b64(await blob.arrayBuffer()); }
  function iaConClave(clave) {
    const llamar = async (prompt, opts = {}) => {
      if (!navigator.onLine) { const e = new Error('sin red'); e.code = 'offline'; throw e; }
      const content = [];
      for (const img of opts.images || []) content.push({ type: 'image', source: { type: 'base64', media_type: img.type && /^image\/(jpeg|png|webp|gif)$/.test(img.type) ? img.type : 'image/jpeg', data: await aBase64(img) } });
      content.push({ type: 'text', text: prompt });
      let r;
      try {
        r = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-api-key': clave, 'anthropic-version': '2026-10-21', 'anthropic-beta': 'server-side-fallback-2026-07-01', 'anthropic-dangerous-direct-browser-access': 'true' },
          body: JSON.stringify({ model: MODELO_IA, max_tokens: 8000, output_config: { effort: 'medium' }, fallbacks: 'default', messages: [{ role: 'user', content }] })
        });
      } catch (e) { const er = new Error('red'); er.code = 'offline'; throw er; }
      if (!r.ok) {
        const er = new Error('http ' + r.status);
        er.code = r.status === 401 || r.status === 403 ? 'clave' : r.status === 429 ? 'rate_limited' : r.status === 402 || r.status === 400 ? 'saldo' : 'upstream_error';
        try { const j = await r.json(); er.detalle = j && j.error && j.error.message; if (/credit|balance|billing/i.test(er.detalle || '')) er.code = 'saldo'; } catch (e) { /* sin detalle */ }
        throw er;
      }
      const j = await r.json();
      if (j.stop_reason === 'refusal') { const er = new Error('refusal'); er.code = 'refused'; throw er; }
      return (j.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('');
    };
    const f = async (prompt, opts) => ({ text: await llamar(prompt, opts), truncated: false });
    f.json = async (prompt, opts) => extraerJSON(await llamar(prompt + '\n\nResponde solo con el JSON, sin texto antes ni después.', opts));
    f.limits = async () => ({ images: { maxCount: 3 } });
    f.propia = true;
    return f;
  }
  async function activarIAPropia() {
    const clave = await leerClave();
    S.ai = clave ? iaConClave(clave) : null;
    S.aiImg = S.ai ? 3 : 0;
  }
  // ---------- IA ----------
  function errIA(e) {
    const c = e && e.code;
    if (['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].includes(c)) { S.ai = null; return 'La IA no está disponible aquí. Puedes usar la plantilla.'; }
    if (c === 'offline') return 'La IA necesita internet. Sin señal puedes usar la plantilla.';
    if (c === 'clave') return 'Tu clave de IA no funciona. Revísala en Ajustes.';
    if (c === 'saldo') return 'Tu cuenta de IA no tiene saldo o rechazó la petición. Revisa tu saldo en Anthropic.';
    if (c === 'refused') return 'La IA no quiso redactar esto. Usa la plantilla o cambia la nota.';
    if (c === 'invalid_json') return 'La IA respondió algo que no pude leer. Intenta otra vez.';
    if (c === 'rate_limited') return 'Llegaste al límite de uso por ahora. Intenta más tarde.';
    if (c === 'cancelled') return '';
    if (c === 'image_rejected' || c === 'images_unavailable') return 'La IA no pudo leer las fotos. Intenta otra vez.';
    return 'La IA no respondió. Intenta otra vez.';
  }
  async function iaHallazgo(r, x) {
    const nota = (x.nota || '').trim();
    const imgs = [];
    for (const f of (x.fotos || []).slice(0, Math.min(3, S.aiImg || 0))) { const bl = await getBlob(fotoRef(f)); if (bl) imgs.push(bl); }
    const prompt = 'Eres supervisor de obra en México, con experiencia en tablaroca, plafones, pintura, acabados e instalaciones. ' +
      'El inspector dictó en campo lo que vio (puede venir sin puntuación, con muletillas o palabras mal escritas por el dictado). ' +
      'Redacta con eso un hallazgo claro y profesional para un reporte de inspección' + (imgs.length ? ', apoyándote en ' + (imgs.length > 1 ? 'las fotos adjuntas' : 'la foto adjunta') + ' (las marcas de color señalan el detalle; los números suelen ser medidas)' : '') + '.\n' +
      'Conserva todos los datos que mencionó: medidas, niveles, ejes, ubicaciones, cantidades y nombres. No inventes nada que no esté en lo dictado o en las fotos.\n\n' +
      'Obra: ' + (nombreObra(r) || '-') + '\nÁrea del reporte: ' + (r.ubicacion || '-') + '\nUbicación anotada: ' + (x.ubicacion || '-') +
      '\nCategoría anotada: ' + (x.categoria || '-') + '\nLo que dictó el inspector: """' + (nota || '(no dictó nada, guíate por las fotos)') + '"""\n\n' +
      'Responde solo con JSON así: {"titulo": "máximo 8 palabras", "descripcion": "2 a 4 oraciones objetivas y técnicas, en español de México", "severidad": "Baja | Media | Alta | Crítica", "recomendacion": "1 o 2 oraciones con la acción concreta para corregir", "ubicacion": "el lugar que mencionó, corto, o vacío si no dijo", "categoria": "una de: ' + CATS.join(', ') + '"}\n' +
      'Criterio de severidad: Crítica = riesgo para personas o para la estructura; Alta = afecta el funcionamiento o hay que corregir antes de continuar; Media = defecto visible que se corrige antes de la entrega; Baja = detalle menor o limpieza.';
    const opts = { modelTier: 'default', cache: false };
    if (imgs.length) opts.images = imgs;
    const j = await S.ai.json(prompt, opts);
    if (j && typeof j === 'object') {
      if (j.titulo) x.titulo = String(j.titulo);
      if (j.descripcion) x.descripcion = String(j.descripcion);
      if (j.recomendacion) x.recomendacion = String(j.recomendacion);
      if (j.ubicacion && !(x.ubicacion || '').trim()) x.ubicacion = String(j.ubicacion).slice(0, 120);
      const cat = CATS.find((c) => c.toLowerCase() === String(j.categoria || '').trim().toLowerCase());
      if (cat) x.categoria = cat;
      const sv = SEVS.find((sx) => sx.toLowerCase() === String(j.severidad || '').trim().toLowerCase().replace('critica', 'crítica'));
      if (sv) x.severidad = sv;
      x.iaFecha = nowISO();
    }
  }
  async function redactarIA(r, x) {
    if (!(x.nota || '').trim() && !(x.fotos || []).length) { toast('Primero dicta lo que ves o toma una foto.'); return; }
    busy(true, 'Redactando el hallazgo…');
    try { await iaHallazgo(r, x); await guardar(r, true); busy(false); renderHallazgo(); toast('Listo. Revisa y corrige lo que haga falta.'); }
    catch (e) { busy(false); const m = errIA(e); if (m) toast(m, 4500); if (!S.ai) renderHallazgo(); }
  }
  async function iaResumen(r) {
    const lista = r.hallazgos.map((x, i) => (i + 1) + '. [' + (x.severidad || '-') + ', ' + (x.estado === 'corregido' ? 'corregido' : 'abierto') + '] ' + (x.titulo || '') + ' — ' + (x.ubicacion || '') + ': ' + (x.descripcion || x.nota || '')).join('\n');
    const prompt = 'Eres supervisor de obra en México. Escribe el resumen ejecutivo de un reporte de inspección.\n\nObra: ' + (nombreObra(r) || '-') + '\nÁrea: ' + (r.ubicacion || '-') +
      '\nFecha: ' + RAPdf.fechaLarga(r.fecha) + '\nTipo: ' + (r.tipo || '-') + '\nHallazgos:\n' + lista.slice(0, 20000) + '\n\n' +
      'Responde solo con JSON así: {"resumen": "un párrafo de 3 a 5 oraciones, objetivo, en español de México, que diga qué se revisó, cuántos hallazgos hay, cuáles son los más importantes y qué falta corregir", "recomendaciones": ["de 3 a 5 recomendaciones generales concretas"]}. No inventes datos.';
    const j = await S.ai.json(prompt, { modelTier: 'default', cache: false });
    if (j && j.resumen) r.resumen = String(j.resumen);
    if (j && Array.isArray(j.recomendaciones)) r.recomendaciones = j.recomendaciones.map(String).filter(Boolean).slice(0, 6);
  }
  async function resumenIA(r) {
    if (!r.hallazgos.length) { toast('Agrega al menos un hallazgo.'); return; }
    busy(true, 'Redactando el resumen…');
    try { await iaResumen(r); await guardar(r, true); busy(false); go('reporte', { keepScroll: true }); toast('Resumen listo. Puedes corregirlo.'); }
    catch (e) { busy(false); const m = errIA(e); if (m) toast(m, 4500); if (!S.ai) go('reporte', { keepScroll: true }); }
  }
  async function iaTodo(r) {
    const hs = r.hallazgos.filter((x) => (x.nota || '').trim() || (x.fotos || []).length);
    if (!hs.length) { toast('Primero agrega hallazgos con lo que dictaste o con fotos.'); return; }
    const conTexto = hs.filter((x) => (x.descripcion || '').trim() && !x.iaFecha).length;
    if (conTexto && !(await dialog({ titulo: '¿Redactar todo con IA?', texto: conTexto + (conTexto === 1 ? ' hallazgo ya tiene' : ' hallazgos ya tienen') + ' descripción escrita por ti. La IA la va a reescribir con lo que dictaste.', ok: 'Redactar todo' }))) return;
    let fallos = 0, msg = '';
    for (let i = 0; i < hs.length; i++) {
      busy(true, 'Redactando hallazgo ' + (i + 1) + ' de ' + hs.length + '…');
      try { await iaHallazgo(r, hs[i]); } catch (e) { fallos++; msg = errIA(e); if (!S.ai || (e && e.code === 'rate_limited')) break; }
    }
    if (S.ai && fallos < hs.length) {
      busy(true, 'Redactando el resumen…');
      try { await iaResumen(r); } catch (e) { msg = errIA(e); fallos++; }
    }
    await guardar(r, true);
    busy(false); go('reporte', { keepScroll: true });
    if (!fallos) toast('Listo: la IA redactó ' + hs.length + (hs.length === 1 ? ' hallazgo' : ' hallazgos') + ' y el resumen. Revísalo antes del PDF.', 5000);
    else toast((msg || 'Algunas partes no se pudieron redactar.') + ' Lo demás quedó listo.', 5500);
  }

  // ---------- PDF ----------
  let fuentesP = null;
  function b64(buf) { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
  function cargarFuentes() {
    if (!fuentesP) {
      const uno = (f) => fetch(f).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('fuente')))).then(b64);
      fuentesP = Promise.all([uno('geist-regular.ttf'), uno('geist-semibold.ttf'), uno('geist-italic.ttf')])
        .then(([regular, bold, italic]) => ({ regular, bold, italic })).catch(() => { fuentesP = null; return null; });
    }
    return fuentesP;
  }
  async function generarPdf(r) {
    if (!window.jspdf) { toast('No cargó el generador de PDF. Revisa tu conexión y vuelve a abrir.'); return; }
    busy(true, 'Armando el PDF…');
    try {
      guardar(r, true);
      const emp = empresa(r.empresaId) || { nombre: '' };
      let logo = null;
      if (emp.logo && emp.logo.ref) {
        const b = await getBlob(emp.logo.ref);
        if (b) logo = { data: new Uint8Array(await b.arrayBuffer()), w: emp.logo.w, h: emp.logo.h, fmt: /png/i.test(b.type) || emp.logo.ref === 'builtin:ra' ? 'PNG' : 'JPEG' };
      }
      const fotos = {}; let faltan = 0;
      for (const x of r.hallazgos) {
        const arr = [];
        for (const f of x.fotos || []) {
          const b = await getBlob(fotoRef(f));
          if (!b) { faltan++; continue; }
          arr.push({ data: new Uint8Array(await b.arrayBuffer()), w: f.w, h: f.h, hora: f.hora || '' });
        }
        if (arr.length) fotos[x.id] = arr;
      }
      const horas = r.hallazgos.flatMap((x) => (x.fotos || []).map((f) => f.hora).filter(Boolean)).sort();
      const datos = Object.assign({}, r, { obra: nombreObra(r), horario: horas.length ? (horas[0] === horas[horas.length - 1] ? horas[0] : horas[0] + '–' + horas[horas.length - 1]) : '' });
      const fuentes = await cargarFuentes();
      const doc = RAPdf.build({ jsPDF: window.jspdf.jsPDF, rep: datos, marca: emp, logo, fotos, fuentes });
      const blob = doc.output('blob');
      const nombre = nombreArchivo(r);
      busy(false);
      if (faltan) toast(faltan + ' foto(s) no se pudieron leer y no salen en el PDF.', 5000);
      if (!S.dl) { await compartirArchivo(blob, nombre, 'application/pdf'); return; }
      try { await S.dl.save({ filename: nombre, data: blob }); toast('PDF listo.'); } catch (e) {
        if (e && e.code === 'declined') return;
        if (e && e.code === 'rate_limited') { toast('Espera un momento y vuelve a intentar.'); return; }
        mostrarEnlace(blob);
      }
    } catch (e) { console.error(e); busy(false); toast('No se pudo armar el PDF.'); }
  }
  async function compartirArchivo(blob, nombre, tipo) {
    try {
      const file = new File([blob], nombre, { type: tipo });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: nombre }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); return; } catch (e) { /* abrir */ }
    mostrarEnlace(blob);
  }
  // ---------- respaldo (app instalable) ----------
  async function exportarRespaldo() {
    busy(true, 'Armando el respaldo…');
    try {
      const docs = [...S.obras, ...S.reps, ...S.empGuardadas].map(clone);
      const refs = new Set();
      S.reps.forEach((r) => (r.hallazgos || []).forEach((h) => (h.fotos || []).forEach((f) => [f.orig, f.marcada].forEach((x) => x && refs.add(x)))));
      S.empGuardadas.forEach((e) => { if (e.logo && e.logo.ref && e.logo.ref !== 'builtin:ra') refs.add(e.logo.ref); });
      const fotos = {};
      for (const ref of refs) { const b = await getBlob(ref); if (b) fotos[ref] = { tipo: b.type, datos: b64(await b.arrayBuffer()) }; }
      const json = JSON.stringify({ app: 'reportes-inspeccion', version: 1, fecha: nowISO(), perfil: S.perfil, docs, fotos });
      busy(false);
      await compartirArchivo(new Blob([json], { type: 'application/json' }), 'Respaldo reportes ' + hoy() + '.json', 'application/json');
    } catch (e) { console.error(e); busy(false); toast('No se pudo armar el respaldo.'); }
  }
  async function importarRespaldo(file) {
    busy(true, 'Leyendo el respaldo…');
    try {
      const d = JSON.parse(await file.text());
      if (!d || d.app !== 'reportes-inspeccion' || !Array.isArray(d.docs)) throw new Error('formato');
      busy(false);
      if (!(await dialog({ titulo: '¿Cargar este respaldo?', texto: 'Trae ' + d.docs.filter((x) => x.tipoDoc === 'reporte').length + ' reportes. Si ya tienes alguno igual, se queda el más reciente.', ok: 'Cargar' }))) return;
      busy(true, 'Cargando…');
      for (const [ref, f] of Object.entries(d.fotos || {})) {
        const bin = atob(f.datos); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        const b = new Blob([u], { type: f.tipo || 'image/jpeg' });
        await idbPut('fotos', ref, b).catch(() => {}); S.blobs.set(ref, b);
      }
      const arr = { reporte: 'reps', obra: 'obras', empresa: 'empGuardadas' };
      for (const doc of d.docs) {
        const k = arr[doc.tipoDoc]; if (!k) continue;
        const cur = S[k].find((o) => o.id === doc.id);
        if (cur && (cur.actualizado || '') >= (doc.actualizado || '')) continue;
        if (cur) { Object.keys(cur).forEach((x) => delete cur[x]); Object.assign(cur, doc); } else S[k].push(doc);
        await S.store.put(keyOf(doc), doc);
      }
      if (d.perfil && !S.perfil.inspector) { S.perfil = d.perfil; await S.store.put('perfil', Object.assign({}, S.perfil, { tipoDoc: 'perfil' })); }
      migrar(); busy(false); go('lista'); toast('Respaldo cargado.');
    } catch (e) { console.error(e); busy(false); toast('Ese archivo no es un respaldo de esta app.'); }
  }
  function mostrarEnlace(blob) {
    const u = URL.createObjectURL(blob);
    $('dlgCard').innerHTML = '<h3>Tu PDF está listo</h3><p>Aquí no se puede guardar directo. Ábrelo y usa Compartir para guardarlo o mandarlo.</p><div class="row"><button class="btn" id="dlgNo">Cerrar</button><a class="btn pri" target="_blank" rel="noopener" href="' + u + '">Abrir PDF</a></div>';
    $('dlg').classList.add('on');
    $('dlgNo').onclick = () => $('dlg').classList.remove('on');
  }

  // ---------- ajustes y empresas ----------
  const logoBox = (e, big) => {
    if (!big) return '<div class="sq" style="background:' + esc(e.color || '#1f2933') + '">' + (e.logo && e.logo.ref ? '<img alt="" data-ref="' + esc(e.logo.ref) + '">' : '<b style="color:#fff">' + esc((e.nombre || '?').charAt(0)) + '</b>') + '</div>';
    return '<div class="logo-prev" style="background:#fff;color:#111;border:1px solid var(--line);justify-content:space-between"><b style="font-size:20px">Reporte de inspección</b>' +
      (e.logo && e.logo.ref ? '<span style="padding:4px;border-radius:6px;background:' + (e.fondoLogo ? esc(e.color || '#1f2933') : 'transparent') + '"><img alt="" data-ref="' + esc(e.logo.ref) + '"></span>' : '<b style="font-size:14px">' + esc(e.nombre) + '</b>') + '</div>';
  };
  function renderAjustes() {
    bottom('');
    const kb = $('claveIA');
    if (kb) {
      kb.hidden = window.RA_MODO !== 'pwa';
      leerClave().then((k) => { $('pClave').value = ''; $('pClave').placeholder = k ? 'Clave guardada (termina en ' + k.slice(-4) + ')' : 'sk-ant-…'; $('bQuitaClave').hidden = !k; });
      $('bGuardaClave').onclick = async () => {
        const k = $('pClave').value.trim();
        if (!/^sk-ant-/.test(k)) { toast('Esa no parece una clave de Anthropic. Empieza con sk-ant-'); return; }
        busy(true, 'Probando tu clave…');
        try { await iaConClave(k)('Responde solo: ok'); await idbPut('kv', '__clave', k); await activarIAPropia(); busy(false); $('pClave').value = ''; renderAjustes(); toast('Clave guardada. Ya puedes redactar con IA.'); }
        catch (e) { busy(false); toast(errIA(e) || 'No se pudo probar la clave.', 5000); }
      };
      $('bQuitaClave').onclick = async () => { await idbDel('kv', '__clave').catch(() => {}); await activarIAPropia(); renderAjustes(); toast('Clave quitada de este teléfono.'); };
    }
    const rb = $('respaldo');
    if (rb) {
      rb.hidden = !(window.RA_MODO === 'pwa');
      $('bExport').onclick = exportarRespaldo;
      $('fImport').onchange = () => { const f = $('fImport').files && $('fImport').files[0]; $('fImport').value = ''; if (f) importarRespaldo(f); };
    }
    $('pInspector').value = S.perfil.inspector || '';
    $('pAlmacen').textContent = textoAlmacen();
    $('empList').innerHTML = empresas().map((e) => '<button class="ecard" data-emp="' + esc(e.id) + '">' + logoBox(e) + '<div><b>' + esc(e.nombre) + '</b><small>' +
      S.obras.filter((o) => o.empresaId === e.id).length + ' obra(s)' + (e.logo ? '' : ' · sin logo') + '</small></div></button>').join('');
    $('empList').querySelectorAll('[data-emp]').forEach((b) => { b.onclick = () => go('empresa', { empId: b.dataset.emp }); });
    hydrate($('empList'));
  }
  $('bAddEmp').onclick = () => {
    const e = { tipoDoc: 'empresa', id: rid(), nombre: 'Nueva empresa', telefono: '', color: COLORES_EMP[0], logo: null, creado: nowISO() };
    S.empGuardadas.push(e); guardarDoc(e, true); go('empresa', { empId: e.id });
  };
  function empEditable(id) {
    let e = S.empGuardadas.find((x) => x.id === id);
    if (!e) { e = Object.assign({ tipoDoc: 'empresa' }, clone(empresa(id))); S.empGuardadas.push(e); }
    e.tipoDoc = 'empresa';
    return e;
  }
  function renderEmpresa() {
    const e = empresa(S.empId);
    $('eTitulo').textContent = e.nombre || 'Empresa';
    $('eBody').innerHTML = '<div style="margin-top:14px" id="ePrev">' + logoBox(e, true) + '</div>' +
      '<p class="hint">El logo sale arriba a la derecha del PDF; si no hay logo, sale el nombre.</p>' +
      '<div class="box"><label class="f"><span>Nombre</span><input data-k="nombre" value="' + esc(e.nombre) + '"></label>' +
      '<label class="f"><span>Teléfono o dato de contacto (opcional)</span><input data-k="telefono" value="' + esc(e.telefono || '') + '"></label></div>' +
      '<div class="sec">Color de la empresa</div><div class="row">' + COLORES_EMP.map((c) => '<button class="sw' + (e.color === c ? ' on' : '') + '" data-col="' + c + '" style="background:' + c + ';border-color:' + (e.color === c ? 'var(--ink)' : 'transparent') + '" aria-label="Color"></button>').join('') + '</div>' +
      '<div class="sec">Logo</div><label class="f" style="display:flex;gap:10px;align-items:center;border:0"><input type="checkbox" id="cFondo" style="width:22px;height:22px"' + (e.fondoLogo ? ' checked' : '') + '><span style="margin:0;font-size:15px;color:var(--ink)">Poner el color detrás del logo en el PDF (para logos claros)</span></label><div class="row"><label class="btn pri">' + ICON.gal + 'Subir logo<input type="file" accept="image/*" id="fLogo" hidden></label>' +
      (e.logo ? '<button class="btn" id="bQuitaLogo">Quitar logo</button>' : '') + '</div>' +
      '<p class="hint">Usa una imagen de tu logo (PNG con fondo transparente se ve mejor). Escoge un color de encabezado donde se lea bien.</p>' +
      '<div class="row" style="margin-top:28px"><button class="btn del" id="bDelE">Eliminar empresa</button></div>';
    const body = $('eBody');
    body.querySelectorAll('[data-k]').forEach((inp) => inp.addEventListener('input', () => {
      const ed = empEditable(e.id); ed[inp.dataset.k] = inp.value; guardarDoc(ed);
      if (inp.dataset.k === 'nombre') { $('eTitulo').textContent = inp.value || 'Empresa'; }
    }));
    body.querySelectorAll('[data-col]').forEach((b) => { b.onclick = () => { const ed = empEditable(e.id); ed.color = b.dataset.col; guardarDoc(ed, true); renderEmpresa(); }; });
    $('cFondo').onchange = () => { const ed = empEditable(e.id); ed.fondoLogo = $('cFondo').checked; guardarDoc(ed, true); renderEmpresa(); };
    $('fLogo').onchange = async () => {
      const file = $('fLogo').files && $('fLogo').files[0]; $('fLogo').value = '';
      if (!file) return;
      busy(true, 'Guardando el logo…');
      try {
        const p = await prepImagen(file, 800, 'image/png');
        const ref = await S.store.putPhoto(p.blob); S.blobs.set(ref, p.blob);
        const ed = empEditable(e.id); const viejo = ed.logo && ed.logo.ref;
        ed.logo = { ref, w: p.w, h: p.h }; await guardarDoc(ed, true);
        if (viejo && viejo !== 'builtin:ra') S.store.delPhoto(viejo);
        busy(false); renderEmpresa();
      } catch (err) { console.error(err); busy(false); toast('No se pudo guardar el logo.'); }
    };
    if ($('bQuitaLogo')) $('bQuitaLogo').onclick = async () => { const ed = empEditable(e.id); const viejo = ed.logo && ed.logo.ref; ed.logo = null; await guardarDoc(ed, true); if (viejo && viejo !== 'builtin:ra') S.store.delPhoto(viejo); renderEmpresa(); };
    $('bDelE').onclick = async () => {
      const usos = S.obras.filter((o) => o.empresaId === e.id).length;
      if (usos) { await dialog({ titulo: 'Esta empresa está en uso', texto: 'Tiene ' + usos + ' obra(s). Cambia la empresa de esas obras primero.', ok: 'Entendido', cancel: '' }); return; }
      if (!(await dialog({ titulo: '¿Eliminar ' + e.nombre + '?', ok: 'Eliminar', peligro: true }))) return;
      const ed = empEditable(e.id); ed.borrado = true; await guardarDoc(ed, true);
      go('ajustes');
    };
    hydrate(body);
  }
  let perfilT;
  $('pInspector').addEventListener('input', () => { S.perfil.inspector = $('pInspector').value; clearTimeout(perfilT); perfilT = setTimeout(() => (S.perfil.actualizado = nowISO(), S.store.put('perfil', Object.assign({}, S.perfil, { tipoDoc: 'perfil' }))).catch(() => toast('No se pudo guardar.')), 700); });
  function textoAlmacen() {
    if (S.store.kind === 'hibrido' && window.RA_MODO === 'pwa') return 'Solo en este teléfono, y funciona sin internet. Haz un respaldo de vez en cuando y guárdalo en Archivos o mándatelo por WhatsApp, por si cambias de teléfono.';
    if (S.store.kind === 'hibrido') return 'Primero en este teléfono, así no pierdes nada aunque se vaya la señal. Cuando hay internet se sube a tu cuenta de Claude, donde solo tú lo ves y lo puedes abrir en otro teléfono o computadora. Ahora: ' + textoEstado().toLowerCase() + '.';
    if (S.store.kind === 'nube') return 'En tu cuenta de Claude. Solo tú los ves, y te aparecen en cualquier teléfono o computadora donde abras esta página.';
    if (S.store.kind === 'local') return 'Solo en este dispositivo. Si borras los datos del navegador, se pierden.';
    return 'No se pudo guardar en ningún lado: lo que hagas se pierde al cerrar. Vuelve a abrir la página con internet.';
  }

  // ---------- editor de marcas ----------
  const COLORES = ['#e5322d', '#ffcc00', '#1fb6e8', '#2fae5c', '#ffffff', '#111111'];
  const GROSOR = { s: 0.004, m: 0.007, l: 0.012 };
  const M = { x: null, i: 0, img: null, shapes: [], tool: 'flecha', color: COLORES[0], size: 'm', cur: null, box: null };
  function punta(ctx, x2, y2, a, hl) {
    ctx.beginPath(); ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hl * Math.cos(a - 0.45), y2 - hl * Math.sin(a - 0.45));
    ctx.lineTo(x2 - hl * Math.cos(a + 0.45), y2 - hl * Math.sin(a + 0.45));
    ctx.closePath(); ctx.fill();
  }
  function dibujar(ctx, W, H, shapes) {
    const B = Math.max(W, H);
    for (const s of shapes) {
      const lw = s.lw * B;
      ctx.save();
      ctx.strokeStyle = s.c; ctx.fillStyle = s.c; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = lw * 0.9;
      const X = (v) => v * W, Y = (v) => v * H;
      if (s.t === 'flecha' || s.t === 'cota') {
        const x1 = X(s.x1), y1 = Y(s.y1), x2 = X(s.x2), y2 = Y(s.y2);
        const a = Math.atan2(y2 - y1, x2 - x1), hl = Math.max(lw * 4.2, B * 0.022);
        const ini = s.t === 'cota' ? hl * 0.6 : 0;
        ctx.beginPath(); ctx.moveTo(x1 + Math.cos(a) * ini, y1 + Math.sin(a) * ini); ctx.lineTo(x2 - Math.cos(a) * hl * 0.6, y2 - Math.sin(a) * hl * 0.6); ctx.stroke();
        punta(ctx, x2, y2, a, hl);
        if (s.t === 'cota') punta(ctx, x1, y1, a + Math.PI, hl);
      } else if (s.t === 'circulo') {
        const cx = X((s.x1 + s.x2) / 2), cy = Y((s.y1 + s.y2) / 2), rx = Math.abs(X(s.x2) - X(s.x1)) / 2, ry = Math.abs(Y(s.y2) - Y(s.y1)) / 2;
        ctx.beginPath(); ctx.ellipse(cx, cy, Math.max(rx, 1), Math.max(ry, 1), 0, 0, Math.PI * 2); ctx.stroke();
      } else if (s.t === 'rect') {
        ctx.strokeRect(X(Math.min(s.x1, s.x2)), Y(Math.min(s.y1, s.y2)), Math.abs(X(s.x2) - X(s.x1)), Math.abs(Y(s.y2) - Y(s.y1)));
      } else if (s.t === 'lapiz') {
        ctx.beginPath(); s.p.forEach((pt, i) => (i ? ctx.lineTo(X(pt[0]), Y(pt[1])) : ctx.moveTo(X(pt[0]), Y(pt[1])))); ctx.stroke();
      } else if (s.t === 'texto') {
        const fs = s.fs * B;
        ctx.font = '700 ' + fs + 'px Barlow, system-ui, sans-serif'; ctx.textBaseline = 'middle';
        const tw = ctx.measureText(s.txt).width, px = fs * 0.35;
        const claro = s.c === '#ffffff' || s.c === '#ffcc00';
        ctx.globalAlpha = 0.92;
        ctx.fillRect(X(s.x1) - px, Y(s.y1) - fs * 0.68, tw + px * 2, fs * 1.36);
        ctx.globalAlpha = 1; ctx.shadowBlur = 0;
        ctx.fillStyle = claro ? '#111' : '#fff';
        ctx.fillText(s.txt, X(s.x1), Y(s.y1) + fs * 0.04);
      }
      ctx.restore();
    }
  }
  async function abrirMarcas(x, i) {
    const f = x.fotos[i]; if (!f) return;
    const blob = await getBlob(f.orig);
    const src = blob ? URL.createObjectURL(blob) : await photoURL(f.orig);
    try { M.img = await loadImg(src); } catch (e) { toast('No se pudo abrir la foto.'); return; }
    M.x = x; M.i = i; M.shapes = clone(f.marcas || []); M.cur = null;
    $('marcas').classList.add('on');
    pintarHerramientas();
    requestAnimationFrame(ajustarLienzo);
  }
  function pintarHerramientas() {
    const tools = [['flecha', 'Flecha'], ['cota', 'Cota o medida'], ['circulo', 'Círculo'], ['rect', 'Rectángulo'], ['lapiz', 'Lápiz'], ['texto', 'Texto o medida']];
    $('mTools').innerHTML = tools.map(([t, l]) => '<button class="tool' + (M.tool === t ? ' on' : '') + '" data-t="' + t + '" aria-label="' + l + '">' + ICON[t] + '</button>').join('') +
      '<button class="tool" id="mSize" aria-label="Grosor">' + ICON.grosor + '</button>';
    $('mColors').innerHTML = COLORES.map((c) => '<button class="sw' + (M.color === c ? ' on' : '') + '" data-c="' + c + '" style="background:' + c + '" aria-label="Color"></button>').join('');
    $('mTools').querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { M.tool = b.dataset.t; pintarHerramientas(); if (M.tool === 'texto') toast('Toca la foto donde va el texto o la medida.', 2200); }; });
    $('mColors').querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => { M.color = b.dataset.c; pintarHerramientas(); }; });
    $('mSize').onclick = () => { M.size = M.size === 's' ? 'm' : M.size === 'm' ? 'l' : 's'; toast('Grosor: ' + ({ s: 'delgado', m: 'medio', l: 'grueso' })[M.size], 1200); };
  }
  function ajustarLienzo() {
    if (!M.img) return;
    const st = $('stage'), cv = $('cv');
    const sw = st.clientWidth, sh = st.clientHeight;
    const r = Math.min(sw / M.img.naturalWidth, sh / M.img.naturalHeight);
    const w = Math.round(M.img.naturalWidth * r), h = Math.round(M.img.naturalHeight * r);
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px';
    cv.style.left = ((sw - w) / 2) + 'px'; cv.style.top = ((sh - h) / 2) + 'px';
    M.box = { w, h, dpr };
    repintar();
  }
  function repintar() {
    const cv = $('cv'), ctx = cv.getContext('2d'), { w, h, dpr } = M.box;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h); ctx.drawImage(M.img, 0, 0, w, h);
    dibujar(ctx, w, h, M.cur ? M.shapes.concat([M.cur]) : M.shapes);
  }
  const ptr = (e) => { const b = $('cv').getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)), Math.min(1, Math.max(0, (e.clientY - b.top) / b.height))]; };
  $('cv').addEventListener('pointerdown', async (e) => {
    e.preventDefault();
    const [px, py] = ptr(e);
    if (M.tool === 'texto') {
      const t = await dialog({ titulo: 'Texto o medida', input: true, ok: 'Poner', texto: 'Ej. 2.75 m' });
      if (t && t.trim()) { M.shapes.push({ t: 'texto', c: M.color, lw: GROSOR[M.size], fs: { s: 0.028, m: 0.04, l: 0.056 }[M.size], x1: px, y1: py, txt: t.trim().slice(0, 60) }); repintar(); }
      return;
    }
    $('cv').setPointerCapture(e.pointerId);
    M.cur = M.tool === 'lapiz' ? { t: 'lapiz', c: M.color, lw: GROSOR[M.size], p: [[px, py]] } : { t: M.tool, c: M.color, lw: GROSOR[M.size], x1: px, y1: py, x2: px, y2: py };
    repintar();
  });
  $('cv').addEventListener('pointermove', (e) => {
    if (!M.cur) return;
    const [px, py] = ptr(e);
    if (M.cur.t === 'lapiz') M.cur.p.push([+px.toFixed(4), +py.toFixed(4)]); else { M.cur.x2 = px; M.cur.y2 = py; }
    repintar();
  });
  const finTrazo = () => {
    if (!M.cur) return;
    const s = M.cur; M.cur = null;
    const big = s.t === 'lapiz' ? s.p.length > 2 : Math.hypot(s.x2 - s.x1, s.y2 - s.y1) > 0.015;
    if (big) M.shapes.push(s);
    repintar();
  };
  $('cv').addEventListener('pointerup', finTrazo);
  $('cv').addEventListener('pointercancel', finTrazo);
  window.addEventListener('resize', () => { if ($('marcas').classList.contains('on')) ajustarLienzo(); });
  $('mUndo').onclick = () => { M.shapes.pop(); repintar(); };
  $('mCancel').onclick = () => { $('marcas').classList.remove('on'); M.img = null; };
  $('mOk').onclick = async () => {
    const x = M.x, r = rep(), f = x.fotos[M.i];
    $('marcas').classList.remove('on');
    if (!f || (JSON.stringify(M.shapes) === JSON.stringify(f.marcas || []) && (f.marcada || !M.shapes.length))) { M.img = null; return; }
    busy(true, 'Guardando las marcas…');
    try {
      const vieja = f.marcada;
      let ref = null;
      if (M.shapes.length) {
        const c = document.createElement('canvas'); c.width = f.w; c.height = f.h;
        const ctx = c.getContext('2d'); ctx.drawImage(M.img, 0, 0, c.width, c.height); dibujar(ctx, c.width, c.height, M.shapes);
        const blob = await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.85));
        ref = await S.store.putPhoto(blob); S.blobs.set(ref, blob);
      }
      f.marcas = clone(M.shapes); f.marcada = ref; x.actualizado = nowISO();
      await guardar(r, true);
      if (vieja) S.store.delPhoto(vieja);
      busy(false); M.img = null;
      if (S.view === 'hallazgo') renderHallazgo();
    } catch (e) { console.error(e); busy(false); toast('No se pudieron guardar las marcas.'); }
  };

  // ---------- arranque ----------
  async function arrancar(hotData) {
    let st = null, docs = [];
    const local = await localStore();
    if (local) {
      st = await hybridStore(local);
      docs = await st.all().catch(() => []);
      S.buscandoNube = !(window.RA_MODO === 'pwa');
      (window.RA_MODO === 'pwa' ? Promise.resolve(null) : cloudStore()).then(async (c) => {
        if (!c) { S.buscandoNube = false; pintarEstado(); if (S.view === 'lista') renderLista(); return; }
        try { const cambios = await st.conectar(c); S.buscandoNube = false; aplicarCambios(cambios); } catch (e) { console.warn('nube', e); S.buscandoNube = false; }
        pintarEstado(); if (S.view === 'lista') renderLista();
      }).catch(() => { S.buscandoNube = false; pintarEstado(); });
      const reintentar = async () => { if (!st.enLinea()) return; aplicarCambios(await st.resincronizar()); };
      window.addEventListener('online', reintentar);
      setInterval(() => { if (st.pendientes()) st.procesar(); }, 30000);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reintentar(); });
    } else {
      try { st = await cloudStore(); } catch (e) { st = null; }
      if (st) { try { docs = await st.all(); } catch (e) { console.warn('nube', e); st = null; } }
      if (!st) { st = memStore(); docs = []; }
    }
    S.store = st;
    S.reps = docs.filter((d) => d.tipoDoc === 'reporte');
    S.obras = docs.filter((d) => d.tipoDoc === 'obra');
    S.empGuardadas = docs.filter((d) => d.tipoDoc === 'empresa');
    try { S.perfil = await st.perfil(); } catch (e) { S.perfil = {}; }
    migrar();
    $('boot').remove();
    const d = hotData || {};
    ['obraId', 'repId', 'halId', 'empId'].forEach((k) => { if (d[k]) S[k] = d[k]; });
    go(d.view || 'lista');
    if (window.RA_MODO === 'pwa') activarIAPropia().then(() => { if (S.view === 'hallazgo') renderHallazgo(); else if (S.view === 'reporte') go('reporte', { keepScroll: true }); });
    else use('sample').then(async (s) => {
      if (!s) return;
      S.ai = s;
      try { const l = await s.limits(); S.aiImg = l && l.images ? l.images.maxCount || 1 : 0; } catch (e) { S.aiImg = 0; }
      if (S.view === 'hallazgo') renderHallazgo(); else if (S.view === 'reporte') go('reporte', { keepScroll: true });
    });
    use('dictation').then((d2) => { if (!d2) return; S.dict = d2; setupDict(d2); if (S.view === 'hallazgo') renderHallazgo(); });
    use('downloads').then((dl) => { S.dl = dl; });
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.ready) hot.ready((data) => arrancar(data)); else arrancar(hot && hot.data);
  window.RAApp = { S, resumenAuto, dibujar };
}
