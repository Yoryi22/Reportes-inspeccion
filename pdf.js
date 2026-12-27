/* Generador del PDF de reporte de inspección (formato de tabla, tamaño carta A4).
   Funciona en el navegador (window.RAPdf) y en Node (module.exports) para pruebas. */
(function (root) {
  const SEV = {
    'Crítica': [196, 30, 45],
    'Alta': [226, 98, 38],
    'Media': [214, 146, 18],
    'Baja': [79, 143, 107]
  };
  const ORDEN_SEV = ['Crítica', 'Alta', 'Media', 'Baja'];
  const INK = [17, 19, 24];
  const GRAY = [107, 114, 128];
  const LGRAY = [190, 195, 203];
  const LINE = [214, 218, 224];
  const HEAD = [243, 244, 246];
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const MES3 = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  function partes(iso) { const [y, m, d] = (iso || '').split('-').map(Number); return y && m && d ? [y, m, d] : null; }
  function fechaLarga(iso) { const p = partes(iso); return p ? p[2] + ' de ' + MESES[p[1] - 1] + ' de ' + p[0] : (iso || ''); }
  function fechaCorta(iso) { const p = partes(iso); return p ? p[2] + ' ' + MES3[p[1] - 1] + ' ' + p[0] : (iso || ''); }

  function build(opt) {
    const { jsPDF, rep, marca = {}, logo, fotos = {}, fuentes } = opt;
    const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
    let FAM = 'helvetica';
    if (fuentes && fuentes.regular && fuentes.bold) {
      try {
        doc.addFileToVFS('G-R.ttf', fuentes.regular); doc.addFont('G-R.ttf', 'Geist', 'normal');
        doc.addFileToVFS('G-B.ttf', fuentes.bold); doc.addFont('G-B.ttf', 'Geist', 'bold');
        if (fuentes.italic) { doc.addFileToVFS('G-I.ttf', fuentes.italic); doc.addFont('G-I.ttf', 'Geist', 'italic'); }
        FAM = 'Geist';
      } catch (e) { FAM = 'helvetica'; }
    }
    const W = doc.internal.pageSize.getWidth();
    const H = doc.internal.pageSize.getHeight();
    const M = 14;
    const CW = W - 2 * M;
    const BOTTOM = H - 17;
    const empresa = marca.nombre || '';
    const hallazgos = (rep.hallazgos || []).slice();
    const tipoDoc = 'Reporte de inspección';
    let y = 0;
    let caja = null; // borde del bloque de hallazgo que se parte entre páginas

    const color = (c) => doc.setTextColor(c[0], c[1], c[2]);
    const fill = (c) => doc.setFillColor(c[0], c[1], c[2]);
    const draw = (c, w) => { doc.setDrawColor(c[0], c[1], c[2]); doc.setLineWidth(w || 0.2); };
    const font = (style, size) => { doc.setFont(FAM, FAM === 'Geist' && style === 'italic' && !(fuentes && fuentes.italic) ? 'normal' : style); doc.setFontSize(size); };
    const lh = (size) => size * 0.3528 * 1.38;
    const wrap = (t, w) => doc.splitTextToSize(String(t == null ? '' : t), w);

    function cabecera() {
      font('bold', 8); color(INK);
      doc.text([rep.obra, rep.nombre].filter(Boolean).join(' · ').slice(0, 90), M, 12);
      draw(INK, 0.4); doc.line(M, 15, W - M, 15);
      y = 22;
    }
    function nuevaPagina() { doc.addPage(); cabecera(); }
    function ensure(h) {
      if (y + h <= BOTTOM) return false;
      if (caja) { draw(LINE, 0.25); doc.rect(M, caja, CW, y - caja); }
      nuevaPagina();
      if (caja) caja = y;
      return true;
    }
    function seccion(t) {
      ensure(14);
      y += 5;
      font('normal', 6.8); color(GRAY);
      doc.text(t.toUpperCase(), M, y, { charSpace: 0.55 });
      y += 3;
    }
    function punto(c, x, yy) { fill(c); doc.circle(x, yy, 0.95, 'F'); }
    function pastilla(t, xRight, yy) {
      font('normal', 6.6);
      const w = doc.getTextWidth(t) + 4.4;
      draw(INK, 0.22); doc.roundedRect(xRight - w, yy - 2.9, w, 4.4, 1.4, 1.4, 'S');
      color(INK); doc.text(t, xRight - w + 2.2, yy + 0.25);
      return w;
    }
    const estadoTxt = (h) => (h.estado === 'corregido' ? 'Corregido' : 'Abierto');
    function sevTxt(h, x, yy, size) {
      const c = SEV[h.severidad] || GRAY;
      punto(c, x + 1, yy - 1);
      font('normal', size || 8.5); color(INK);
      doc.text(h.severidad || '—', x + 3.2, yy);
    }

    // ---------- Encabezado de la primera página ----------
    font('bold', 20); color(INK);
    doc.text(tipoDoc, M, 19);
    if (logo) {
      let lh2 = 11, lw2 = 11 * logo.w / logo.h;
      if (lw2 > 42) { lw2 = 42; lh2 = 42 * logo.h / logo.w; }
      if (marca.fondoLogo && marca.color && /^#[0-9a-f]{6}$/i.test(marca.color)) {
        const n = parseInt(marca.color.slice(1), 16);
        fill([n >> 16, (n >> 8) & 255, n & 255]); doc.roundedRect(W - M - lw2 - 3, 20 - lh2 - 2.5, lw2 + 3, lh2 + 3, 1.2, 1.2, 'F');
        doc.addImage(logo.data, logo.fmt || 'PNG', W - M - lw2 - 1.5, 20 - lh2 - 1, lw2, lh2);
      } else doc.addImage(logo.data, logo.fmt || 'PNG', W - M - lw2, 20 - lh2, lw2, lh2);
    } else if (empresa) {
      font('bold', 9.5); color(INK);
      doc.text(empresa, W - M, 19, { align: 'right' });
    }
    draw(INK, 0.5); doc.line(M, 23, W - M, 23);
    y = 26;

    // ---------- Datos generales ----------
    seccion('Datos generales');
    const datos = [
      ['Obra', rep.obra], ['Asunto', rep.nombre],
      ['Fecha de visita', fechaCorta(rep.fecha) + (rep.horario ? ' · ' + rep.horario : '')], ['Reporte N.º', rep.numero ? String(rep.numero) : ''],
      ['Elaborado por', rep.inspector], ['Empresa', empresa],
      ['Cliente', rep.cliente], ['Ubicación / área', rep.ubicacion],
      ['Tipo de inspección', rep.tipo], ['Recibe', rep.recibe]
    ].filter((d) => d[1]);
    const LW = 27, VW = CW / 2 - LW;
    for (let i = 0; i < datos.length; i += 2) {
      const par = datos.slice(i, i + 2);
      font('normal', 8.5);
      const lines = par.map((d) => wrap(d[1], VW - 4));
      const rh = Math.max(6.8, Math.max(...lines.map((l) => l.length)) * lh(8.5) + 3.2);
      ensure(rh);
      [0, 1].forEach((j) => {
        const x = M + j * (CW / 2);
        fill(HEAD); doc.rect(x, y, LW, rh, 'F');
        draw(LINE); doc.rect(x, y, LW, rh); doc.rect(x + LW, y, VW, rh);
        if (!par[j]) return;
        font('normal', 7.3); color(GRAY); doc.text(par[j][0], x + 2.2, y + 4.4);
        font('normal', 8.5); color(INK);
        lines[j].forEach((ln, k) => doc.text(ln, x + LW + 2.2, y + 4.5 + k * lh(8.5)));
      });
      y += rh;
    }

    // ---------- Resumen de hallazgos ----------
    seccion('Resumen de hallazgos');
    const cnt = {}; ORDEN_SEV.forEach((s) => { cnt[s] = 0; });
    let abiertos = 0;
    hallazgos.forEach((h) => { if (h.severidad) cnt[h.severidad] = (cnt[h.severidad] || 0) + 1; if (h.estado !== 'corregido') abiertos++; });
    const celdas = [['Total', hallazgos.length]].concat(ORDEN_SEV.map((s) => [s, cnt[s]]), [['Abiertos', abiertos], ['Corregidos', hallazgos.length - abiertos]]);
    const cw = CW / celdas.length;
    ensure(18);
    celdas.forEach((c, i) => {
      const x = M + i * cw;
      fill(HEAD); doc.rect(x, y, cw, 6.6, 'F');
      draw(LINE); doc.rect(x, y, cw, 6.6); doc.rect(x, y + 6.6, cw, 10);
      let tx = x + 2.2;
      if (SEV[c[0]]) { punto(SEV[c[0]], x + 3.2, y + 3.3); tx = x + 5.4; }
      font('normal', 7.3); color(GRAY); doc.text(c[0], tx, y + 4.4);
      font('normal', 15); color(c[1] ? INK : LGRAY); doc.text(String(c[1]), x + 2.2, y + 14.2);
    });
    y += 16.6;

    // ---------- Resumen ejecutivo ----------
    if (rep.resumen) {
      seccion('Resumen ejecutivo');
      font('normal', 8.8); color(INK);
      wrap(rep.resumen, CW).forEach((ln) => { ensure(lh(8.8)); doc.text(ln, M, y + 3); y += lh(8.8); });
      y += 1;
    }
    const recs = (rep.recomendaciones || []).filter(Boolean);
    if (recs.length) {
      seccion('Recomendaciones generales');
      recs.forEach((r) => {
        font('normal', 8.8);
        wrap(r, CW - 5).forEach((ln, k) => {
          ensure(lh(8.8));
          if (!k) { fill(INK); doc.rect(M + 0.4, y + 1.6, 1.3, 1.3, 'F'); }
          color(INK); doc.text(ln, M + 4, y + 3); y += lh(8.8);
        });
        y += 0.8;
      });
    }

    // ---------- Lista de hallazgos ----------
    if (hallazgos.length) {
      seccion('Hallazgos');
      const cols = [12, 0, 34, 24, 32, 22];
      cols[1] = CW - cols.reduce((a, b) => a + b, 0);
      const heads = ['N.º', 'Hallazgo', 'Ubicación', 'Severidad', 'Responsable', 'Estado'];
      const encab = () => {
        fill(INK); doc.rect(M, y, CW, 7, 'F');
        font('bold', 7.4); doc.setTextColor(255, 255, 255);
        let x = M; heads.forEach((t, i) => { doc.text(t, x + 2.2, y + 4.6); x += cols[i]; });
        y += 7;
      };
      ensure(15); encab();
      hallazgos.forEach((h, i) => {
        font('bold', 8.5); const t1 = wrap(h.titulo || '(sin título)', cols[1] - 4);
        font('normal', 8.5); const t2 = wrap(h.ubicacion || '', cols[2] - 4); const t3 = wrap(h.responsable || '', cols[4] - 4);
        const rh = Math.max(7.6, Math.max(t1.length, t2.length, t3.length) * lh(8.5) + 3.4);
        if (ensure(rh)) encab();
        let x = M;
        draw(LINE); cols.forEach((w) => { doc.rect(x, y, w, rh); x += w; });
        x = M;
        font('normal', 8.5); color(GRAY); doc.text(String(i + 1).padStart(2, '0'), x + 2.2, y + 4.8); x += cols[0];
        font('bold', 8.5); color(INK); t1.forEach((ln, k) => doc.text(ln, x + 2.2, y + 4.8 + k * lh(8.5))); x += cols[1];
        font('normal', 8.5); t2.forEach((ln, k) => doc.text(ln, x + 2.2, y + 4.8 + k * lh(8.5))); x += cols[2];
        sevTxt(h, x + 2.2, y + 4.8); x += cols[3];
        font('normal', 8.5); color(INK); t3.forEach((ln, k) => doc.text(ln, x + 2.2, y + 4.8 + k * lh(8.5))); x += cols[4];
        pastilla(estadoTxt(h), x + cols[5] - 2.2, y + 4.4);
        y += rh;
      });
    }

    // ---------- Detalle de hallazgos ----------
    const filaDato = (label, texto, estilo) => {
      font(estilo || 'normal', 8.5);
      const ls = wrap(texto, CW - 30 - 4).slice(0, 60);
      const rh = Math.max(6.8, ls.length * lh(8.5) + 3.2);
      ensure(rh);
      fill(HEAD); doc.rect(M, y, 30, rh, 'F');
      draw(LINE); doc.line(M, y, W - M, y); doc.line(M + 30, y, M + 30, y + rh);
      font('normal', 7.3); color(GRAY); doc.text(label, M + 2.2, y + 4.4);
      font(estilo || 'normal', 8.5); color(estilo === 'italic' ? GRAY : INK);
      ls.forEach((ln, k) => doc.text(ln, M + 32.2, y + 4.5 + k * lh(8.5)));
      y += rh;
    };
    const pie = (f, n, x, yy, w) => {
      font('bold', 7); color(INK); doc.text('Foto ' + n, x, yy);
      if (f.hora) { font('normal', 7); color(GRAY); doc.text(f.hora, x + w, yy, { align: 'right' }); }
    };
    hallazgos.forEach((h, i) => {
      nuevaPagina();
      if (i === 0) { seccion('Detalle de hallazgos'); y += 1; }
      caja = y;
      // barra de título
      fill(HEAD); doc.rect(M, y, CW, 9.5, 'F');
      font('normal', 9); color(GRAY); doc.text('#' + String(i + 1).padStart(2, '0'), M + 3, y + 6.2);
      const pw = (() => { font('normal', 6.6); return doc.getTextWidth(estadoTxt(h)) + 4.4; })();
      font('normal', 8.5); const sw = doc.getTextWidth(h.severidad || '—') + 3.2;
      font('bold', 10.5); color(INK);
      const tl = wrap(h.titulo || '(sin título)', CW - 16 - pw - sw - 8);
      doc.text(tl[0] + (tl.length > 1 ? '…' : ''), M + 13, y + 6.3);
      pastilla(estadoTxt(h), W - M - 3, y + 5.6);
      sevTxt(h, W - M - 3 - pw - 3 - sw, y + 6.2);
      y += 9.5;
      if (tl.length > 1) filaDato('Hallazgo', h.titulo, 'bold');
      if (h.ubicacion) filaDato('Ubicación', h.ubicacion);
      if (h.categoria) filaDato('Categoría', h.categoria);
      if (h.responsable) filaDato('Responsable', h.responsable);
      if (h.descripcion) filaDato('Descripción', h.descripcion);
      if (h.recomendacion) filaDato('Recomendación', h.recomendacion);
      if (h.nota && h.nota.trim() !== (h.descripcion || '').trim()) filaDato('Nota de campo', h.nota, 'italic');
      const fs = fotos[h.id] || [];
      if (fs.length) {
        draw(LINE); doc.line(M, y, W - M, y);
        const iw = CW - 6;
        const f0 = fs[0];
        let w0 = iw, h0 = iw * f0.h / f0.w;
        if (h0 > 112) { h0 = 112; w0 = h0 * f0.w / f0.h; }
        ensure(h0 + 12);
        y += 3;
        const x0 = M + 3 + (iw - w0) / 2;
        doc.addImage(f0.data, 'JPEG', x0, y, w0, h0, undefined, 'FAST');
        y += h0 + 3.6;
        pie(f0, 1, x0, y, w0);
        y += 3;
        const extra = fs.slice(1);
        const gw = (iw - 6) / 3;
        for (let k = 0; k < extra.length; k += 3) {
          const fila = extra.slice(k, k + 3);
          const gh = Math.min(46, Math.max(...fila.map((f) => gw * f.h / f.w)));
          if (!ensure(gh + 11)) { draw(LINE); doc.line(M, y, W - M, y); }
          y += 3;
          fila.forEach((f, j) => {
            const r = Math.min(gw / f.w, gh / f.h);
            const w2 = f.w * r, h2 = f.h * r;
            const x = M + 3 + j * (gw + 3);
            doc.addImage(f.data, 'JPEG', x, y, w2, h2, undefined, 'FAST');
            pie(f, k + j + 2, x, y + gh + 3.6, gw);
          });
          y += gh + 6.6;
        }
        y += 1;
      }
      draw(LINE, 0.25); doc.rect(M, caja, CW, y - caja);
      caja = null;
      y += 4;
    });

    // ---------- Firmas ----------
    if (y + 30 > BOTTOM) nuevaPagina(); else y += 10;
    const fw = (CW - 20) / 2;
    draw(INK, 0.3);
    doc.line(M, y + 12, M + fw, y + 12);
    doc.line(M + fw + 20, y + 12, W - M, y + 12);
    font('bold', 8); color(INK);
    doc.text('Elaboró', M, y + 16.5);
    doc.text('Recibió', M + fw + 20, y + 16.5);
    font('normal', 8); color(GRAY);
    doc.text([rep.inspector, empresa].filter(Boolean).join(' · ') || ' ', M, y + 20.5);
    doc.text(rep.recibe || 'Nombre y firma', M + fw + 20, y + 20.5);

    // ---------- Pie de página y numeración ----------
    const n = doc.getNumberOfPages();
    for (let p = 1; p <= n; p++) {
      doc.setPage(p);
      draw(LINE, 0.25); doc.line(M, H - 12, W - M, H - 12);
      font('normal', 7); color(GRAY);
      doc.text([empresa, marca.telefono, tipoDoc + (rep.numero ? ' · N.º ' + rep.numero : '')].filter(Boolean).join(' · ').slice(0, 110), M, H - 7.5);
      font('normal', 7.5); color(INK);
      doc.text(p + '  /  ' + n, W - M, H - 7.5, { align: 'right' });
      if (p > 1) { font('normal', 8); color(GRAY); doc.text(fechaCorta(rep.fecha) + ' · Página ' + p + ' de ' + n, W - M, 12, { align: 'right' }); }
    }
    return doc;
  }

  const api = { build, fechaLarga, fechaCorta, SEV, ORDEN_SEV };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RAPdf = api;
})(typeof window !== 'undefined' ? window : globalThis);
