// Arquivo .stella no navegador: WebP (a prévia) + blocos SLYT (layout) e SLBG (fundo).
// Espelha src/profile/stellaFile.ts do bot.

const enc = new TextEncoder();
const dec = new TextDecoder();
export const MAX_BYTES = 8 * 1024 * 1024;

const ascii = (b, o) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);
const u32 = (b, o) => b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24 >>> 0);

function readChunks(bytes) {
  if (bytes.length < 12 || ascii(bytes, 0) !== 'RIFF' || ascii(bytes, 8) !== 'WEBP') return null;
  const end = Math.min(bytes.length, 8 + (u32(bytes, 4) >>> 0));
  const chunks = [];
  let off = 12;
  while (off + 8 <= end) {
    const id = ascii(bytes, off);
    const size = u32(bytes, off + 4) >>> 0;
    if (off + 8 + size > end) return null;
    chunks.push({ id, data: bytes.subarray(off + 8, off + 8 + size) });
    off += 8 + size + (size & 1);
  }
  return chunks;
}

function isImage(b) {
  return (b[0] === 0x89 && b[1] === 0x50) || (b[0] === 0xff && b[1] === 0xd8) || (b.length > 12 && ascii(b, 0) === 'RIFF' && ascii(b, 8) === 'WEBP');
}

/** Lê .stella, JSON puro ou imagem comum. Devolve { layout, background } ou { error }. */
export function parseStella(bytes) {
  if (bytes.length > MAX_BYTES) return { error: 'O arquivo passa de 8 MB.' };
  const chunks = readChunks(bytes);
  if (chunks) {
    const slyt = chunks.find((c) => c.id === 'SLYT');
    const slbg = chunks.find((c) => c.id === 'SLBG');
    if (!slyt && !slbg) return { layout: null, background: bytes };
    let layout = null;
    if (slyt) {
      try {
        layout = JSON.parse(dec.decode(slyt.data));
      } catch {
        return { error: 'O layout dentro do arquivo está corrompido.' };
      }
    }
    return { layout, background: slbg ? slbg.data.slice() : null };
  }
  const head = dec.decode(bytes.subarray(0, 64)).trimStart();
  if (head.startsWith('{')) {
    try {
      return { layout: JSON.parse(dec.decode(bytes)), background: null };
    } catch {
      return { error: 'JSON inválido.' };
    }
  }
  if (isImage(bytes)) return { layout: null, background: bytes };
  return { error: 'Não reconheci o arquivo.' };
}

function chunk(id, data) {
  const pad = data.length & 1;
  const out = new Uint8Array(8 + data.length + pad);
  out.set(enc.encode(id), 0);
  new DataView(out.buffer).setUint32(4, data.length, true);
  out.set(data, 8);
  return out;
}

function concat(parts) {
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

/**
 * Monta o .stella. previewWebp pode ser null (navegador sem WebP): aí o arquivo
 * leva só os blocos, sem imagem, e o bot aceita do mesmo jeito.
 */
export function buildStella(previewWebp, width, height, layout, background) {
  const image = previewWebp ? (readChunks(previewWebp) ?? []).filter((c) => c.id !== 'SLYT' && c.id !== 'SLBG') : [];
  // Formato estendido: se a prévia já tem VP8X, fica como está; senão, criamos um
  // com as flags certas para os blocos que existem.
  if (!image.some((c) => c.id === 'VP8X')) {
    const has = (id) => image.some((c) => c.id === id);
    const vp8x = new Uint8Array(10);
    vp8x[0] = (has('ICCP') ? 0x20 : 0) | (has('ALPH') || has('VP8L') ? 0x10 : 0) | (has('EXIF') ? 0x08 : 0) | (has('XMP ') ? 0x04 : 0);
    const w = width - 1;
    const h = height - 1;
    vp8x.set([w & 255, (w >> 8) & 255, (w >> 16) & 255, h & 255, (h >> 8) & 255, (h >> 16) & 255], 4);
    image.unshift({ id: 'VP8X', data: vp8x });
  }
  const body = concat([
    enc.encode('WEBP'),
    ...image.map((c) => chunk(c.id, c.data)),
    chunk('SLYT', enc.encode(JSON.stringify(layout))),
    ...(background ? [chunk('SLBG', background)] : []),
  ]);
  const head = new Uint8Array(8);
  head.set(enc.encode('RIFF'), 0);
  new DataView(head.buffer).setUint32(4, body.length, true);
  return concat([head, body]);
}
