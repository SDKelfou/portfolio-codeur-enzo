/* Un seul fichier PDF : la consigne, le cahier des charges et les images. Fonctionne dans le navigateur et sur le serveur, sans dépendance. */
const W = 595;
const H = 842;
const M = 48;

/* Largeurs de Helvetica, de l'espace au tilde, en millièmes */
const REG = "278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584".split(" ").map(Number);
const EXTRA = { "€": 128, "‚": 130, "„": 132, "…": 133, "Œ": 140, "‘": 145, "’": 146, "“": 147, "”": 148, "•": 149, "–": 150, "—": 151, "™": 153, "œ": 156 };
const code = (c) => EXTRA[c] ?? (c.codePointAt(0) === 0x202f ? 160 : c.codePointAt(0) < 256 && !(c.codePointAt(0) > 126 && c.codePointAt(0) < 160) ? c.codePointAt(0) : 63);
const wide = (s, size, bold) => {
  let n = 0;
  for (const c of s) {
    const base = c.normalize("NFD").charCodeAt(0);
    n += REG[base - 32] ?? 600;
  }
  /* le gras est un peu plus large : marge prise pour ne jamais dépasser */
  return (n * size * (bold ? 1.09 : 1.01)) / 1000;
};
const show = (s) =>
  `(${[...s]
    .map((c) => {
      const n = code(c);
      return n === 40 || n === 41 || n === 92 ? `\\${String.fromCharCode(n)}` : n < 32 || n > 126 ? `\\${n.toString(8).padStart(3, "0")}` : String.fromCharCode(n);
    })
    .join("")})`;

function wrap(s, size, bold, max) {
  const out = [];
  let row = "";
  for (let word of s.split(/ +/)) {
    while (wide(word, size, bold) > max) {
      let n = word.length;
      while (n > 1 && wide(word.slice(0, n), size, bold) > max) n--;
      if (row) out.push(row);
      row = "";
      out.push(word.slice(0, n));
      word = word.slice(n);
    }
    const next = row ? `${row} ${word}` : word;
    if (wide(next, size, bold) > max) {
      out.push(row);
      row = word;
    } else row = next;
  }
  if (row) out.push(row);
  return out;
}

const plain = (s) => s.replace(/\*\*(.+?)\*\*/g, "$1").replace(/\\([*_`#[\]<>|\\])/g, "$1").replace(/\t/g, " ");

/* images : { bytes: Uint8Array JPEG, w, h, text } */
export function makePdf({ title, text, images = [] }) {
  const pages = [];
  let page = null;
  let y = 0;
  const turn = () => {
    page = { ops: [], pics: [] };
    pages.push(page);
    y = H - M;
  };
  turn();
  const put = (s, { size = 10.5, bold = false, x = M, gap = 0, keep = 0 } = {}) => {
    const lead = size * 1.4;
    const rows = wrap(plain(s), size, bold, W - M - x);
    y -= gap;
    if (y - lead - keep < M) turn();
    for (const r of rows) {
      if (y - lead < M) turn();
      y -= lead;
      page.ops.push(`BT /F${bold ? 2 : 1} ${size} Tf ${x} ${y.toFixed(1)} Td ${show(r)} Tj ET`);
    }
  };
  for (const l of text.split("\n")) {
    if (l.startsWith("# ")) put(l.slice(2), { size: 19, bold: true, gap: 12, keep: 40 });
    else if (l.startsWith("## ")) put(l.slice(3), { size: 13, bold: true, gap: 12, keep: 30 });
    else if (l.startsWith("### ")) put(l.slice(4), { size: 11, bold: true, gap: 6, keep: 20 });
    else if (l.startsWith("- ")) put(`• ${l.slice(2)}`, { x: M + 6, gap: 2 });
    else if (l.trim()) put(l, { gap: 4 });
  }
  images.forEach((im, i) => {
    const room = W - 2 * M;
    const k = Math.min(room / im.w, 430 / im.h, 1.5);
    const w = im.w * k;
    const h = im.h * k;
    if (!i) turn();
    if (y - h - 60 < M) turn();
    put(im.text, { bold: true, gap: 14 });
    y -= h + 8;
    page.pics.push(i);
    page.ops.push(`q ${w.toFixed(1)} 0 0 ${h.toFixed(1)} ${M} ${y.toFixed(1)} cm /I${i} Do Q`);
  });

  const enc = new TextEncoder();
  const parts = [];
  const at = [];
  let size = 0;
  const add = (x) => {
    const b = typeof x === "string" ? enc.encode(x) : x;
    parts.push(b);
    size += b.length;
  };
  const obj = (n, head, data) => {
    at[n] = size;
    add(`${n} 0 obj\n${head}\n`);
    if (data) {
      add("stream\n");
      add(data);
      add("\nendstream\n");
    }
    add("endobj\n");
  };
  const firstPic = 6;
  const firstPage = firstPic + images.length;
  add("%PDF-1.4\n%\u00e2\u00e3\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${firstPage + i * 2} 0 R`).join(" ")}] >>`);
  obj(3, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  obj(4, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  obj(5, `<< /Title ${show(title)} >>`);
  images.forEach((im, i) => obj(firstPic + i, `<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bytes.length} >>`, im.bytes));
  pages.forEach((p, i) => {
    const ops = enc.encode(p.ops.join("\n"));
    obj(firstPage + i * 2, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Contents ${firstPage + i * 2 + 1} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << ${p.pics.map((n) => `/I${n} ${firstPic + n} 0 R`).join(" ")} >> >> >>`);
    obj(firstPage + i * 2 + 1, `<< /Length ${ops.length} >>`, ops);
  });
  const xref = size;
  add(`xref\n0 ${at.length}\n0000000000 65535 f \n${at.slice(1).map((n) => `${String(n).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${at.length} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(size);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

/* Taille d'un JPEG en couleurs ; null si le fichier n'en est pas un (ou s'il ne peut pas entrer tel quel dans un PDF). */
export function jpegSize(b) {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  for (let i = 2; i + 9 < b.length; ) {
    if (b[i] !== 0xff) return null;
    const m = b[i + 1];
    if (m === 0xff) i++;
    else if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return b[i + 9] === 3 ? { w: b[i + 7] * 256 + b[i + 8], h: b[i + 5] * 256 + b[i + 6] } : null;
    else i += 2 + b[i + 2] * 256 + b[i + 3];
  }
  return null;
}
