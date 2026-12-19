// Gerado por scripts/build-gerador.mjs a partir de src/profile/draw.ts. Não edite aqui.
/**
 * Desenho do cartão de perfil a partir de um layout. Não depende do Node: roda igual
 * no bot (@napi-rs/canvas) e no gerador (canvas do navegador). O gerador usa a cópia
 * compilada deste arquivo (npm run gerador).
 */
import { nearestWeight } from './fonts.js';
import { canvasSize, isIdentity, PLACEHOLDERS, } from './layout.js';
const nf = new Intl.NumberFormat('pt-BR');
/** Progresso até o próximo múltiplo de `step`: fração (0–1), próximo alvo e quanto falta. */
export function xpProgress(xp, step = 1000) {
    const s = Math.max(1, step);
    const base = Math.floor(Math.max(0, xp) / s) * s;
    return { fraction: (Math.max(0, xp) - base) / s, next: base + s, left: base + s - Math.max(0, xp) };
}
const segmenter = new Intl.Segmenter('pt-BR', { granularity: 'grapheme' });
const graphemes = (s) => Array.from(segmenter.segment(s), (x) => x.segment);
export function paint(ctx, fill, x, y, w, h) {
    if (typeof fill === 'string')
        return fill;
    // Gradiente linear atravessando a caixa no ângulo pedido.
    const a = (fill.angle * Math.PI) / 180;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const half = (Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a))) / 2;
    const dx = Math.cos(a) * half;
    const dy = Math.sin(a) * half;
    const g = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
    for (const [offset, color] of fill.stops)
        g.addColorStop(offset, color);
    return g;
}
function roundedPath(ctx, x, y, w, h, radius) {
    const max = Math.min(w, h) / 2;
    const r = Array.isArray(radius) ? radius : [radius ?? 0, radius ?? 0, radius ?? 0, radius ?? 0];
    const [tl, tr, br, bl] = r.map((v) => Math.max(0, Math.min(max, v)));
    ctx.beginPath();
    ctx.moveTo(x + tl, y);
    ctx.lineTo(x + w - tr, y);
    ctx.arcTo(x + w, y, x + w, y + tr, tr);
    ctx.lineTo(x + w, y + h - br);
    ctx.arcTo(x + w, y + h, x + w - br, y + h, br);
    ctx.lineTo(x + bl, y + h);
    ctx.arcTo(x, y + h, x, y + h - bl, bl);
    ctx.lineTo(x, y + tl);
    ctx.arcTo(x, y, x + tl, y, tl);
    ctx.closePath();
}
function applyCommon(ctx, el) {
    ctx.globalAlpha = el.opacity ?? 1;
    if (el.shadow) {
        ctx.shadowColor = el.shadow.color;
        ctx.shadowBlur = el.shadow.blur;
        ctx.shadowOffsetX = el.shadow.x;
        ctx.shadowOffsetY = el.shadow.y;
    }
}
function drawRect(ctx, el) {
    roundedPath(ctx, el.x, el.y, el.w, el.h, el.radius);
    ctx.fillStyle = paint(ctx, el.fill, el.x, el.y, el.w, el.h);
    ctx.fill();
    if (el.stroke && el.stroke.width > 0) {
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = el.stroke.color;
        ctx.lineWidth = el.stroke.width;
        ctx.stroke();
    }
}
function avatarPath(ctx, el, grow = 0) {
    const x = el.x - grow;
    const y = el.y - grow;
    const s = el.size + grow * 2;
    if (el.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(x + s / 2, y + s / 2, s / 2, 0, Math.PI * 2);
        ctx.closePath();
    }
    else {
        roundedPath(ctx, x, y, s, s, el.shape === 'square' ? 0 : (el.radius ?? el.size * 0.2) + grow);
    }
}
function drawAvatar(ctx, el, avatar) {
    // Borda: uma forma maior por trás (a sombra vai nela).
    if (el.stroke && el.stroke.width > 0) {
        avatarPath(ctx, el, el.stroke.width);
        ctx.fillStyle = el.stroke.color;
        ctx.fill();
        ctx.shadowColor = 'transparent';
    }
    ctx.save();
    avatarPath(ctx, el);
    if (avatar) {
        ctx.clip();
        ctx.drawImage(avatar, el.x, el.y, el.size, el.size);
    }
    else {
        ctx.fillStyle = '#000000';
        ctx.fill();
    }
    ctx.restore();
}
export function fillTemplate(text, values, upper = false) {
    const p = xpProgress(values.xpNumber);
    const extra = {
        xp_pct: `${Math.floor(p.fraction * 100)}%`,
        xp_next: nf.format(p.next),
        xp_left: nf.format(p.left),
        level: nf.format(Math.floor(Math.max(0, values.xpNumber) / 1000)),
    };
    const base = {
        name: values.name,
        username: values.username,
        xp: values.xp,
        xp_rank: values.xp_rank,
        worth: values.worth,
        worth_rank: values.worth_rank,
        invested: values.invested,
    };
    const out = text.replace(/\{([a-z_]+)\}/g, (m, k) => {
        if (k === 'coin' || !PLACEHOLDERS.includes(k))
            return m;
        // Marcador conhecido sem valor (dado que o bot não conseguiu buscar): fica vazio.
        return extra[k] ?? base[k] ?? values.more?.[k] ?? '';
    });
    return upper ? out.toLocaleUpperCase('pt-BR') : out;
}
function setFont(ctx, el, r) {
    ctx.font = `${nearestWeight(el.font, r.weight ?? el.weight)} ${r.size ?? el.size}px "${el.font}", "Segoe UI", sans-serif`;
    ctx.letterSpacing = `${el.letterSpacing ?? 0}px`;
}
/** Monta os pedaços de um texto (com moedas e corte por largura), sem desenhar. */
export function layoutText(ctx, el, values, assets) {
    const pieces = [];
    for (const run of el.runs) {
        run.text.split('{coin}').forEach((part, i) => {
            if (i > 0) {
                if (assets.coin)
                    pieces.push({ kind: 'coin', run });
                else if (assets.coinText)
                    pieces.push({ kind: 'text', text: assets.coinText, run });
            }
            const text = fillTemplate(part, values, el.uppercase === true);
            if (text)
                pieces.push({ kind: 'text', text, run });
        });
    }
    const widthOf = (p) => {
        if (p.kind === 'coin')
            return (p.run.size ?? el.size) * 1.1;
        setFont(ctx, el, p.run);
        return ctx.measureText(p.text).width;
    };
    let total = pieces.reduce((a, p) => a + widthOf(p), 0);
    if (el.maxWidth && total > el.maxWidth) {
        while (pieces.length && total > el.maxWidth) {
            const last = pieces[pieces.length - 1];
            if (last.kind === 'coin') {
                pieces.pop();
            }
            else {
                const g = graphemes(last.text.replace(/…$/, ''));
                if (g.length <= 1)
                    pieces.pop();
                else
                    last.text = `${g.slice(0, -1).join('').trimEnd()}…`;
            }
            total = pieces.reduce((a, p) => a + widthOf(p), 0);
        }
    }
    const left = el.align === 'center' ? el.x - total / 2 : el.align === 'right' ? el.x - total : el.x;
    const maxSize = Math.max(el.size, ...el.runs.map((r) => r.size ?? el.size));
    return { pieces, left, width: total, maxSize };
}
function drawText(ctx, el, values, assets) {
    const lay = layoutText(ctx, el, values, assets);
    let x = lay.left;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const baseAlpha = el.opacity ?? 1;
    // O degradê atravessa a caixa do texto inteiro (todos os trechos juntos).
    const box = { x: lay.left, y: el.y - lay.maxSize * 0.8, w: Math.max(lay.width, 1), h: lay.maxSize };
    for (const p of lay.pieces) {
        const size = p.run.size ?? el.size;
        ctx.globalAlpha = baseAlpha * (p.run.opacity ?? 1);
        if (p.kind === 'coin') {
            const s = size * 0.95;
            ctx.drawImage(assets.coin, x + size * 0.05, el.y - s * 0.82, s, s);
            x += size * 1.1;
        }
        else {
            setFont(ctx, el, p.run);
            ctx.fillStyle = paint(ctx, p.run.color ?? el.color, box.x, box.y, box.w, box.h);
            ctx.fillText(p.text, x, el.y);
            x += ctx.measureText(p.text).width;
        }
    }
}
function drawProgress(ctx, el, values) {
    const f = Math.min(1, Math.max(0, xpProgress(values.xpNumber, el.step).fraction));
    if (el.style === 'bar') {
        const r = el.radius ?? el.h / 2;
        roundedPath(ctx, el.x, el.y, el.w, el.h, r);
        ctx.fillStyle = paint(ctx, el.track, el.x, el.y, el.w, el.h);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        if (f > 0) {
            // A parte cheia é recortada da barra inteira, para os cantos ficarem certos.
            ctx.save();
            roundedPath(ctx, el.x, el.y, el.w, el.h, r);
            ctx.clip();
            roundedPath(ctx, el.x, el.y, Math.max(el.w * f, Math.min(el.w, r * 2)), el.h, r);
            ctx.fillStyle = paint(ctx, el.fill, el.x, el.y, el.w, el.h);
            ctx.fill();
            ctx.restore();
        }
        if (el.stroke && el.stroke.width > 0) {
            roundedPath(ctx, el.x, el.y, el.w, el.h, r);
            ctx.strokeStyle = el.stroke.color;
            ctx.lineWidth = el.stroke.width;
            ctx.stroke();
        }
        return;
    }
    // Roda
    const t = Math.min(el.thickness ?? el.w * 0.12, el.w / 2);
    const cx = el.x + el.w / 2;
    const cy = el.y + el.w / 2;
    const radius = el.w / 2 - t / 2;
    const a0 = ((el.startAngle ?? -90) * Math.PI) / 180;
    ctx.lineWidth = t;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = paint(ctx, el.track, el.x, el.y, el.w, el.w);
    ctx.stroke();
    ctx.shadowColor = 'transparent';
    if (f > 0) {
        ctx.beginPath();
        ctx.arc(cx, cy, radius, a0, a0 + Math.PI * 2 * f);
        ctx.lineCap = f < 1 ? 'round' : 'butt';
        ctx.strokeStyle = paint(ctx, el.fill, el.x, el.y, el.w, el.w);
        ctx.stroke();
    }
    if (el.stroke && el.stroke.width > 0) {
        ctx.lineWidth = el.stroke.width;
        ctx.strokeStyle = el.stroke.color;
        ctx.beginPath();
        ctx.arc(cx, cy, el.w / 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(0, el.w / 2 - t), 0, Math.PI * 2);
        ctx.stroke();
    }
}
/** Caixa de um elemento (para selecionar e arrastar no gerador). */
export function elementBounds(ctx, el, values, assets) {
    if (el.type === 'rect' || el.type === 'progress')
        return { x: el.x, y: el.y, w: el.w, h: el.h };
    if (el.type === 'avatar')
        return { x: el.x, y: el.y, w: el.size, h: el.size };
    const lay = layoutText(ctx, el, values, assets);
    return { x: lay.left, y: el.y - lay.maxSize * 0.9, w: Math.max(lay.width, 10), h: lay.maxSize * 1.15 };
}
/**
 * Desenha o cartão inteiro no contexto, no quadro do layout (1920×1080 ou 1080×1920)
 * (quem chama aplica a escala para o tamanho final).
 */
export function drawProfile(ctx, layout, values, assets) {
    const { w: W, h: H } = canvasSize(layout);
    const bg = layout.background;
    if (bg.type === 'color') {
        ctx.fillStyle = paint(ctx, bg.fill, 0, 0, W, H);
        ctx.fillRect(0, 0, W, H);
    }
    else if (assets.background) {
        // "cover": preenche tudo, cortando o que sobrar, centralizado.
        const img = assets.background;
        const k = Math.max(W / img.width, H / img.height);
        const w = img.width * k;
        const h = img.height * k;
        ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    }
    else {
        ctx.fillStyle = '#2b2d31';
        ctx.fillRect(0, 0, W, H);
    }
    for (const el of drawOrder(layout.elements)) {
        ctx.save();
        applyCommon(ctx, el);
        if (el.type === 'rect')
            drawRect(ctx, el);
        else if (el.type === 'avatar')
            drawAvatar(ctx, el, assets.avatar);
        else if (el.type === 'progress')
            drawProgress(ctx, el, values);
        else
            drawText(ctx, el, values, assets);
        ctx.restore();
    }
}
/** Ordem de desenho: o avatar e os textos com nome/@ vão por último, para nada cobri-los. */
export function drawOrder(elements) {
    return [...elements.filter((e) => !isIdentity(e)), ...elements.filter(isIdentity)];
}