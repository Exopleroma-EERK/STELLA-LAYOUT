// Gerado por scripts/build-gerador.mjs a partir de src/profile/layout.ts. Não edite aqui.
/**
 * Layout do cartão de perfil (formato v1). Coordenadas em 1920×1080 (paisagem) ou 1080×1920 (retrato).
 * O mesmo JSON é gerado pelo site do gerador e lido aqui; veja docs/perfil-layout.md.
 */
import { ALL_FONTS } from './fonts.js';
export const CANVAS_W = 1920;
export const CANVAS_H = 1080;
/** Fontes aceitas: as do sistema e as do Google Fonts (veja fonts.ts). */
export const LAYOUT_FONTS = ALL_FONTS;
export const PLACEHOLDERS = [
    // Identidade
    'name',
    'username',
    'nick',
    'display',
    'user_id',
    // Membro no servidor
    'roles',
    'top_role',
    'joined',
    'joined_days',
    'created',
    'account_days',
    'boost_since',
    // XP
    'xp',
    'xp_rank',
    'xp_pct',
    'xp_next',
    'xp_left',
    'level',
    'xp_today',
    'rewards_hour',
    // Economia
    'worth',
    'worth_rank',
    'invested',
    'wallet',
    'bank',
    'balance',
    'currency',
    'ranked',
    'coin',
    // Perfil
    'likes',
    'dislikes',
    'score',
    // Servidor
    'server',
    'members',
    'online',
    'server_roles',
    'channels',
    'emojis',
    'boosts',
    'boost_level',
    'server_created',
    'date',
];
/** Quais marcadores os textos do layout usam. */
export function usedPlaceholders(layout) {
    const used = new Set();
    for (const el of layout.elements) {
        if (el.type !== 'text')
            continue;
        for (const r of el.runs)
            for (const m of r.text.matchAll(/\{([a-z_]+)\}/g))
                used.add(m[1]);
    }
    return used;
}
/** Regras para ninguém se passar por outra pessoa: a identidade real tem que aparecer. */
export const IDENTITY = {
    minAvatar: 120,
    minNameSize: 28,
    minOpacity: 0.9,
    minNameWidth: 200,
};
/** O elemento mostra a identidade real (é desenhado por cima de tudo). */
export function isIdentity(el) {
    return el.type === 'avatar' || (el.type === 'text' && el.runs.some((r) => /\{(name|username)\}/.test(r.text)));
}
export const LIMITS = {
    elements: 40,
    runs: 8,
    textLength: 120,
    coord: 4000,
    fontSize: 400,
    stroke: 60,
    blur: 100,
    gradientStops: 8,
};
const INK = '#1f2328';
const INK_SOFT = '#4b5563';
const FONT = 'Segoe UI';
const label = (x, text) => ({
    type: 'text', x, y: 972, runs: [{ text }], size: 24, weight: 700, color: INK_SOFT, font: FONT, align: 'left', letterSpacing: 2, uppercase: true,
});
const value = (x, runs) => ({
    type: 'text', x, y: 1030, runs, size: 44, weight: 800, color: INK, font: FONT, align: 'left', maxWidth: 360,
});
const rank = (key) => ({ text: ` {${key}}`, size: 34, weight: 600, color: INK_SOFT });
/** O cartão padrão: paisagem e a barra embaixo à esquerda. */
export const DEFAULT_LAYOUT = {
    v: 1,
    background: { type: 'default' },
    elements: [
        { type: 'rect', x: 0, y: 800, w: 1422, h: 280, radius: [0, 48, 0, 0], fill: '#c8d0d8', opacity: 0.96 },
        { type: 'avatar', x: 18, y: 831, size: 234, shape: 'circle', stroke: { color: '#ffffff', width: 6 } },
        { type: 'text', x: 288, y: 888, runs: [{ text: '{name}' }], size: 46, weight: 700, color: INK, font: FONT, align: 'left', maxWidth: 1100 },
        { type: 'text', x: 288, y: 928, runs: [{ text: '@{username}' }], size: 28, weight: 500, color: INK_SOFT, font: FONT, align: 'left', maxWidth: 1100 },
        label(288, 'XP'),
        value(288, [{ text: '{xp}' }, rank('xp_rank')]),
        label(668, 'Patrimônio'),
        value(668, [{ text: '{coin} {worth}' }, rank('worth_rank')]),
        label(1048, 'Em ações'),
        value(1048, [{ text: '{coin} {invested}' }]),
    ],
};
/** Tamanho do quadro do layout: 1920×1080 em paisagem, 1080×1920 em retrato. */
export function canvasSize(layout) {
    return layout.orientation === 'portrait' ? { w: CANVAS_H, h: CANVAS_W } : { w: CANVAS_W, h: CANVAS_H };
}
const center = (x, y, runs, size, weight, color, extra = {}) => ({
    type: 'text', x, y, runs, size, weight, color, font: FONT, align: 'center', ...extra,
});
/** O cartão padrão em retrato: avatar no meio, por cima de um cartão embaixo. */
export const DEFAULT_PORTRAIT_LAYOUT = {
    v: 1,
    orientation: 'portrait',
    background: { type: 'default' },
    elements: [
        { type: 'rect', x: 0, y: 1240, w: 1080, h: 680, radius: [56, 56, 0, 0], fill: '#c8d0d8', opacity: 0.96 },
        { type: 'avatar', x: 400, y: 1100, size: 280, shape: 'circle', stroke: { color: '#ffffff', width: 8 } },
        center(540, 1462, [{ text: '{name}' }], 60, 700, INK, { maxWidth: 960 }),
        center(540, 1512, [{ text: '@{username}' }], 32, 500, INK_SOFT, { maxWidth: 960 }),
        center(190, 1640, [{ text: 'XP' }], 24, 700, INK_SOFT, { letterSpacing: 2, uppercase: true }),
        center(190, 1702, [{ text: '{xp}' }, rank('xp_rank')], 42, 800, INK, { maxWidth: 330 }),
        center(540, 1640, [{ text: 'Patrimônio' }], 24, 700, INK_SOFT, { letterSpacing: 2, uppercase: true }),
        center(540, 1702, [{ text: '{coin} {worth}' }, rank('worth_rank')], 42, 800, INK, { maxWidth: 330 }),
        center(890, 1640, [{ text: 'Em ações' }], 24, 700, INK_SOFT, { letterSpacing: 2, uppercase: true }),
        center(890, 1702, [{ text: '{coin} {invested}' }], 42, 800, INK, { maxWidth: 330 }),
    ],
};
export const defaultLayoutFor = (o) => (o === 'portrait' ? DEFAULT_PORTRAIT_LAYOUT : DEFAULT_LAYOUT);
class Checker {
    errors = [];
    fail(path, msg) {
        if (this.errors.length < 15)
            this.errors.push(`${path}: ${msg}`);
    }
    obj(v, path) {
        if (v && typeof v === 'object' && !Array.isArray(v))
            return v;
        this.fail(path, 'deveria ser um objeto');
        return null;
    }
    num(v, path, min, max, fallback) {
        if (v === undefined && fallback !== undefined)
            return fallback;
        if (typeof v !== 'number' || !Number.isFinite(v)) {
            this.fail(path, 'deveria ser um número');
            return fallback ?? min;
        }
        return Math.min(max, Math.max(min, v));
    }
    color(v, path, fallback) {
        if (v === undefined && fallback !== undefined)
            return fallback;
        if (typeof v === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v))
            return v.toLowerCase();
        this.fail(path, 'cor inválida (use #rrggbb ou #rrggbbaa)');
        return fallback ?? '#000000';
    }
    fill(v, path) {
        if (typeof v === 'string')
            return this.color(v, path);
        const o = this.obj(v, path);
        if (!o)
            return '#000000';
        if (o.type !== 'linear')
            this.fail(`${path}.type`, 'só "linear" é aceito');
        const stops = Array.isArray(o.stops) ? o.stops.slice(0, LIMITS.gradientStops) : [];
        if (stops.length < 2)
            this.fail(`${path}.stops`, 'precisa de pelo menos 2 cores');
        return {
            type: 'linear',
            angle: this.num(o.angle, `${path}.angle`, -360, 360, 90),
            stops: stops.map((s, i) => {
                const pair = Array.isArray(s) ? s : [];
                return [this.num(pair[0], `${path}.stops[${i}][0]`, 0, 1), this.color(pair[1], `${path}.stops[${i}][1]`)];
            }),
        };
    }
    opacity(v, path) {
        return v === undefined ? undefined : this.num(v, path, 0, 1);
    }
    shadow(v, path) {
        if (v === undefined)
            return undefined;
        const o = this.obj(v, path);
        if (!o)
            return undefined;
        return {
            color: this.color(o.color, `${path}.color`, '#00000080'),
            blur: this.num(o.blur, `${path}.blur`, 0, LIMITS.blur, 10),
            x: this.num(o.x, `${path}.x`, -200, 200, 0),
            y: this.num(o.y, `${path}.y`, -200, 200, 0),
        };
    }
    stroke(v, path) {
        if (v === undefined)
            return undefined;
        const o = this.obj(v, path);
        if (!o)
            return undefined;
        return { color: this.color(o.color, `${path}.color`), width: this.num(o.width, `${path}.width`, 0, LIMITS.stroke) };
    }
    text(v, path) {
        if (typeof v !== 'string') {
            this.fail(path, 'deveria ser um texto');
            return '';
        }
        if (v.length > LIMITS.textLength)
            this.fail(path, `texto maior que ${LIMITS.textLength} caracteres`);
        for (const m of v.matchAll(/\{([a-z_]+)\}/g)) {
            if (!PLACEHOLDERS.includes(m[1]))
                this.fail(path, `marcador desconhecido {${m[1]}}`);
        }
        // Um @ escrito à mão pode imitar outra pessoa: o @ só vem pelo {username}.
        if (/@\s*[\p{L}\p{N}_.]/u.test(v.replace(/@?\{username\}/g, '')))
            this.fail(path, 'não escreva um @ fixo; use o marcador {username}');
        return v.slice(0, LIMITS.textLength);
    }
}
const C = LIMITS.coord;
function element(ck, raw, path) {
    const o = ck.obj(raw, path);
    if (!o)
        return null;
    const base = { opacity: ck.opacity(o.opacity, `${path}.opacity`), shadow: ck.shadow(o.shadow, `${path}.shadow`) };
    const clean = (e) => Object.fromEntries(Object.entries(e).filter(([, v]) => v !== undefined));
    switch (o.type) {
        case 'rect': {
            let radius;
            if (Array.isArray(o.radius)) {
                if (o.radius.length !== 4)
                    ck.fail(`${path}.radius`, 'use um número ou 4 números');
                radius = [0, 1, 2, 3].map((i) => ck.num(o.radius[i], `${path}.radius[${i}]`, 0, 2000, 0));
            }
            else if (o.radius !== undefined) {
                radius = ck.num(o.radius, `${path}.radius`, 0, 2000);
            }
            return clean({
                type: 'rect',
                x: ck.num(o.x, `${path}.x`, -C, C),
                y: ck.num(o.y, `${path}.y`, -C, C),
                w: ck.num(o.w, `${path}.w`, 0, C),
                h: ck.num(o.h, `${path}.h`, 0, C),
                radius,
                fill: ck.fill(o.fill, `${path}.fill`),
                stroke: ck.stroke(o.stroke, `${path}.stroke`),
                ...base,
            });
        }
        case 'avatar': {
            const shape = o.shape === 'rounded' || o.shape === 'square' ? o.shape : 'circle';
            if (o.shape !== undefined && o.shape !== shape)
                ck.fail(`${path}.shape`, 'use "circle", "rounded" ou "square"');
            return clean({
                type: 'avatar',
                x: ck.num(o.x, `${path}.x`, -C, C),
                y: ck.num(o.y, `${path}.y`, -C, C),
                size: ck.num(o.size, `${path}.size`, 8, 1080),
                shape,
                radius: o.radius === undefined ? undefined : ck.num(o.radius, `${path}.radius`, 0, 540),
                stroke: ck.stroke(o.stroke, `${path}.stroke`),
                ...base,
            });
        }
        case 'text': {
            const rawRuns = typeof o.text === 'string' ? [{ text: o.text }] : Array.isArray(o.runs) ? o.runs : null;
            if (!rawRuns || rawRuns.length === 0)
                ck.fail(`${path}.runs`, 'precisa de "text" ou "runs"');
            if (rawRuns && rawRuns.length > LIMITS.runs)
                ck.fail(`${path}.runs`, `no máximo ${LIMITS.runs} trechos`);
            const runs = (rawRuns ?? []).slice(0, LIMITS.runs).map((r, i) => {
                const ro = ck.obj(r, `${path}.runs[${i}]`) ?? {};
                return clean({
                    text: ck.text(ro.text, `${path}.runs[${i}].text`),
                    size: ro.size === undefined ? undefined : ck.num(ro.size, `${path}.runs[${i}].size`, 4, LIMITS.fontSize),
                    weight: ro.weight === undefined ? undefined : ck.num(ro.weight, `${path}.runs[${i}].weight`, 100, 900),
                    color: ro.color === undefined ? undefined : ck.fill(ro.color, `${path}.runs[${i}].color`),
                    opacity: ck.opacity(ro.opacity, `${path}.runs[${i}].opacity`),
                });
            });
            const font = typeof o.font === 'string' && LAYOUT_FONTS.includes(o.font) ? o.font : FONT;
            if (o.font !== undefined && o.font !== font)
                ck.fail(`${path}.font`, `fonte "${String(o.font).slice(0, 40)}" não disponível (escolha uma da lista do gerador)`);
            const align = o.align === 'center' || o.align === 'right' ? o.align : 'left';
            return clean({
                type: 'text',
                x: ck.num(o.x, `${path}.x`, -C, C),
                y: ck.num(o.y, `${path}.y`, -C, C),
                runs,
                size: ck.num(o.size, `${path}.size`, 4, LIMITS.fontSize, 40),
                weight: ck.num(o.weight, `${path}.weight`, 100, 900, 400),
                color: ck.fill(o.color ?? '#ffffff', `${path}.color`),
                font,
                align,
                letterSpacing: o.letterSpacing === undefined ? undefined : ck.num(o.letterSpacing, `${path}.letterSpacing`, -20, 60),
                maxWidth: o.maxWidth === undefined ? undefined : ck.num(o.maxWidth, `${path}.maxWidth`, 10, C),
                uppercase: o.uppercase === true ? true : undefined,
                ...base,
            });
        }
        case 'progress': {
            const style = o.style === 'ring' ? 'ring' : 'bar';
            if (o.style !== undefined && o.style !== style)
                ck.fail(`${path}.style`, 'use "bar" ou "ring"');
            const w = ck.num(o.w, `${path}.w`, 4, C);
            const h = style === 'ring' ? w : ck.num(o.h, `${path}.h`, 2, C);
            return clean({
                type: 'progress',
                style,
                x: ck.num(o.x, `${path}.x`, -C, C),
                y: ck.num(o.y, `${path}.y`, -C, C),
                w,
                h,
                thickness: o.thickness === undefined ? undefined : ck.num(o.thickness, `${path}.thickness`, 1, 540),
                radius: o.radius === undefined ? undefined : ck.num(o.radius, `${path}.radius`, 0, 2000),
                startAngle: o.startAngle === undefined ? undefined : ck.num(o.startAngle, `${path}.startAngle`, -360, 360),
                track: ck.fill(o.track ?? '#00000055', `${path}.track`),
                fill: ck.fill(o.fill ?? '#57f287', `${path}.fill`),
                stroke: ck.stroke(o.stroke, `${path}.stroke`),
                step: o.step === undefined ? undefined : Math.round(ck.num(o.step, `${path}.step`, 10, 10_000_000)),
                ...base,
            });
        }
        default:
            ck.fail(`${path}.type`, 'tipo desconhecido (use "rect", "avatar", "text" ou "progress")');
            return null;
    }
}
const visible = (opacity) => (opacity ?? 1) >= IDENTITY.minOpacity;
const alphaOfColor = (c) => (c.length === 9 ? parseInt(c.slice(7), 16) / 255 : 1);
/** A parte mais transparente da cor ou do degradê. */
const alphaOf = (f) => (typeof f === 'string' ? alphaOfColor(f) : Math.min(...f.stops.map(([, c]) => alphaOfColor(c))));
/** A identidade real (avatar e nome) precisa aparecer inteira e legível. */
function checkIdentity(ck, elements, size) {
    const avatarOk = elements.some((e) => e.type === 'avatar' &&
        e.size >= IDENTITY.minAvatar &&
        visible(e.opacity) &&
        e.x >= 0 && e.y >= 0 && e.x + e.size <= size.w && e.y + e.size <= size.h);
    if (!avatarOk) {
        ck.fail('identidade', `precisa de um avatar de pelo menos ${IDENTITY.minAvatar} px, inteiro dentro da imagem e com opacidade de ${IDENTITY.minOpacity * 100}% ou mais`);
    }
    const nameOk = elements.some((e) => {
        if (e.type !== 'text' || !visible(e.opacity))
            return false;
        if (e.maxWidth !== undefined && e.maxWidth < IDENTITY.minNameWidth)
            return false;
        const run = e.runs.find((r) => r.text.includes('{name}'));
        if (!run || !visible(run.opacity))
            return false;
        const px = run.size ?? e.size;
        return px >= IDENTITY.minNameSize && alphaOf(run.color ?? e.color) >= IDENTITY.minOpacity && e.x >= 0 && e.x <= size.w && e.y - px * 0.7 >= 0 && e.y <= size.h;
    });
    if (!nameOk) {
        ck.fail('identidade', `precisa de um texto com {name} de pelo menos ${IDENTITY.minNameSize} px, dentro da imagem, sem transparência e com largura máxima de ${IDENTITY.minNameWidth} px ou mais`);
    }
}
/** Confere e limpa um layout vindo de fora. */
export function validateLayout(raw) {
    const ck = new Checker();
    const o = ck.obj(raw, 'layout');
    if (!o)
        return { ok: false, errors: ck.errors };
    if (o.v !== 1)
        ck.fail('v', 'versão não suportada (esperado 1)');
    const orientation = o.orientation === 'portrait' ? 'portrait' : 'landscape';
    if (o.orientation !== undefined && o.orientation !== 'portrait' && o.orientation !== 'landscape')
        ck.fail('orientation', 'use "landscape" ou "portrait"');
    let background = { type: 'default' };
    const bg = ck.obj(o.background ?? { type: 'default' }, 'background');
    if (bg) {
        if (bg.type === 'image')
            background = { type: 'image' };
        else if (bg.type === 'color')
            background = { type: 'color', fill: ck.fill(bg.fill, 'background.fill') };
        else if (bg.type !== 'default')
            ck.fail('background.type', 'use "default", "image" ou "color"');
    }
    const rawEls = Array.isArray(o.elements) ? o.elements : [];
    if (!Array.isArray(o.elements))
        ck.fail('elements', 'deveria ser uma lista');
    if (rawEls.length > LIMITS.elements)
        ck.fail('elements', `no máximo ${LIMITS.elements} elementos`);
    const elements = rawEls
        .slice(0, LIMITS.elements)
        .map((e, i) => element(ck, e, `elements[${i}]`))
        .filter((e) => e !== null);
    if (!ck.errors.length)
        checkIdentity(ck, elements, canvasSize({ orientation }));
    if (ck.errors.length)
        return { ok: false, errors: ck.errors };
    return { ok: true, layout: orientation === 'portrait' ? { v: 1, orientation, background, elements } : { v: 1, background, elements } };
}