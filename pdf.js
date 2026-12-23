// PDF作成。画像も書体も入れず、文字と線だけで作る（書体は開いた端末のものを使う）。
const Pdf = (() => {
  const W = 595, H = 842, M = 40;
  // 英数字はHelveticaの字幅(1000分の1)。日本語は全角。
  const digits = Array(10).fill(556);
  const NORMAL = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, ...digits, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
  const BOLD = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, ...digits, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584];
  const latin = c => c >= ' ' && c <= '~';
  const clean = s => String(s).normalize('NFC').replace(/µ/g, 'μ').replace(/[\u0000-\u001f]/g, ' ').replace(/[\ud800-\udbff][\udc00-\udfff]|[\ud800-\udfff]/g, '〓');
  const width = (s, size, bold) => { let w = 0; for (const c of clean(s)) w += latin(c) ? (bold ? BOLD : NORMAL)[c.charCodeAt(0) - 32] : 1000; return w * size / 1000; };
  const n2 = x => +x.toFixed(2);
  const rgb = col => { const h = INKS[col] || col; return [1, 3, 5].map(i => +(parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(' '); };

  // 図形や文字を、ページごとのPDFの命令にしてためる。y は上から数える。
  function doc() {
    const pages = []; let out, ox = 0, oy = 0;
    const path = (pts, close) => pts.map((p, i) => `${n2(p[0] + ox)} ${n2(H - p[1] - oy)} ${i ? 'l' : 'm'}`).join(' ') + (close ? ' h' : '');
    const d = {
      W, H, M, pages, y: 0,
      page() { pages.push(out = []); d.y = M; },
      need(h) { if (d.y + h > H - M) { d.page(); return true; } return false; },
      shift(x, y, f) { ox = x; oy = y; f(); ox = oy = 0; },
      width,
      cut(s, w, size, bold) { s = String(s); if (width(s, size, bold) <= w) return s; let c = [...s]; while (c.length && width(c.join('') + '…', size, bold) > w) c.pop(); return c.join('') + '…'; },
      rect(x, y, w, h, col, r = 0) {
        w = Math.max(0, w); h = Math.max(0, h); r = Math.min(r, w / 2, h / 2);
        const X = x + ox, Y = H - y - oy - h, p = (...a) => a.map(n2).join(' ');
        if (!r) return void out.push(`${rgb(col)} rg ${p(X, Y, w, h)} re f`);
        const k = r * .448, R = X + w, T = Y + h;
        out.push(`${rgb(col)} rg ${p(X + r, Y)} m ${p(R - r, Y)} l ${p(R - k, Y, R, Y + k, R, Y + r)} c ${p(R, T - r)} l ${p(R, T - k, R - k, T, R - r, T)} c ${p(X + r, T)} l ${p(X + k, T, X, T - k, X, T - r)} c ${p(X, Y + r)} l ${p(X, Y + k, X + k, Y, X + r, Y)} c f`);
      },
      line(pts, col, w = 1, { dash = '', close = false, fill = '', alpha = 1 } = {}) {
        const p = path(pts, close);
        if (fill) out.push(`q /A${Math.round(alpha * 100)} gs ${rgb(fill)} rg ${p} f Q`);
        if (col && w) out.push(`q ${rgb(col)} RG ${w} w 1 J 1 j [${dash}] 0 d ${p} S Q`);
      },
      dot(x, y, r, col) { d.rect(x - r - 1, y - r - 1, r * 2 + 2, r * 2 + 2, '#ffffff', r + 1); d.rect(x - r, y - r, r * 2, r * 2, col, r); },
      text(x, y, s, { size = 10, at = 'start', bold = false, col = 'ink' } = {}) {
        s = clean(s); if (!s) return;
        const w = width(s, size, bold), X = x + ox - (at === 'end' ? w : at === 'middle' ? w / 2 : 0), runs = s.match(/[ -~]+|[^ -~]+/g);
        // 日本語の太字は、文字のふちを少し描いて太く見せる（小さい字はつぶれるので、しない）。
        out.push(`BT ${rgb(col)} rg ${rgb(col)} RG ${n2(size * .025)} w ${n2(X)} ${n2(H - y - oy)} Td ` + runs.map(t => latin(t[0])
          ? `/${bold ? 'B' : 'L'} ${size} Tf 0 Tr (${t.replace(/[\\()]/g, '\\$&')}) Tj`
          : `/J ${size} Tf ${bold && size >= 11 ? 2 : 0} Tr <${[...t].map(c => c.charCodeAt(0).toString(16).padStart(4, '0')).join('')}> Tj`).join(' ') + ' ET');
      }
    };
    d.page();
    return d;
  }

  const enc = new TextEncoder();
  async function shrink(s) {
    if (!window.CompressionStream) return { b: enc.encode(s), f: '' };
    const r = new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('deflate')));
    return { b: new Uint8Array(await r.arrayBuffer()), f: '/Filter/FlateDecode' };
  }
  async function make(title, build) {
    const d = doc(); build(d);
    const parts = [], at = []; let size = 0;
    const put = b => { b = typeof b === 'string' ? enc.encode(b) : b; parts.push(b); size += b.length; };
    const obj = (id, ...b) => { at[id] = size; put(`${id} 0 obj\n`); b.forEach(put); put('\nendobj\n'); };
    const hex = 'FEFF' + [...Array(title.length)].map((_, i) => title.charCodeAt(i).toString(16).padStart(4, '0')).join('');
    const N = d.pages.length, first = 10;
    put('%PDF-1.5\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10]));
    obj(1, '<</Type/Catalog/Pages 2 0 R/Lang(ja)>>');
    obj(2, `<</Type/Pages/Count ${N}/MediaBox[0 0 ${W} ${H}]/Resources 4 0 R/Kids[${d.pages.map((_, i) => `${first + i * 2} 0 R`).join(' ')}]>>`);
    obj(3, `<</Title<${hex}>>>`);
    const alphas = [...new Set(d.pages.flat().flatMap(s => (s.match(/\/A(\d+) gs/) || []).slice(1)))];
    obj(4, `<</Font<</L 5 0 R/B 6 0 R/J 7 0 R>>/ExtGState<<${alphas.map(a => `/A${a}<</ca ${a / 100}>>`).join('')}>>>>`);
    obj(5, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>');
    obj(6, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>');
    obj(7, '<</Type/Font/Subtype/Type0/BaseFont/HeiseiKakuGo-W5/Encoding/UniJIS-UCS2-H/DescendantFonts[8 0 R]>>');
    obj(8, '<</Type/Font/Subtype/CIDFontType0/BaseFont/HeiseiKakuGo-W5/CIDSystemInfo<</Registry(Adobe)/Ordering(Japan1)/Supplement 2>>/DW 1000/FontDescriptor 9 0 R>>');
    obj(9, '<</Type/FontDescriptor/FontName/HeiseiKakuGo-W5/Flags 4/FontBBox[-92 -250 1010 922]/ItalicAngle 0/Ascent 752/Descent -221/CapHeight 737/StemV 114>>');
    for (let i = 0; i < N; i++) {
      const id = first + i * 2, no = `${i + 1} / ${N}`;
      const { b, f } = await shrink(d.pages[i].join('\n') + `\nBT ${rgb('sub')} rg 0 Tr /L 8 Tf ${n2(W - M - width(no, 8))} 20 Td (${no}) Tj ET`);
      obj(id, `<</Type/Page/Parent 2 0 R/Contents ${id + 1} 0 R>>`);
      obj(id + 1, `<<${f}/Length ${b.length}>>stream\n`, b, '\nendstream');
    }
    const xref = size, n = at.length;
    put(`xref\n0 ${n}\n0000000000 65535 f \n${at.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${n}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${xref}\n%%EOF`);
    return { blob: new Blob(parts, { type: 'application/pdf' }), pages: N };
  }
  return { make };
})();
