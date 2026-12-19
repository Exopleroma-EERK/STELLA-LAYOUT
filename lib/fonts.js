// Gerado por scripts/build-gerador.mjs a partir de src/profile/fonts.ts. Não edite aqui.
/**
 * Fontes do cartão de perfil. Puro: roda no bot e no gerador.
 *
 * - Sistema: as que já vinham com o Windows (só funcionam onde estiverem instaladas).
 * - Google Fonts: licença livre; o bot baixa sob demanda e o gerador carrega pelo CSS
 *   do Google Fonts. Os pesos de cada uma foram conferidos no Google Fonts.
 */
export const SYSTEM_FONTS = [
    'Segoe UI',
    'Arial',
    'Bahnschrift',
    'Comic Sans MS',
    'Consolas',
    'Georgia',
    'Impact',
    'Segoe Print',
    'Segoe Script',
    'Times New Roman',
    'Trebuchet MS',
    'Verdana',
];
export const GOOGLE_FONTS = {
    'Inter': { cat: 'Sem serifa', weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
    'Roboto': { cat: 'Sem serifa', weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
    'Poppins': { cat: 'Sem serifa', weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
    'Montserrat': { cat: 'Sem serifa', weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
    'Nunito': { cat: 'Sem serifa', weights: [200, 300, 400, 500, 600, 700, 800, 900] },
    'Raleway': { cat: 'Sem serifa', weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
    'Outfit': { cat: 'Sem serifa', weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
    'Space Grotesk': { cat: 'Sem serifa', weights: [300, 400, 500, 600, 700] },
    'Rubik': { cat: 'Sem serifa', weights: [300, 400, 500, 600, 700, 800, 900] },
    'Lexend': { cat: 'Sem serifa', weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
    'Work Sans': { cat: 'Sem serifa', weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
    'DM Sans': { cat: 'Sem serifa', weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
    'Manrope': { cat: 'Sem serifa', weights: [200, 300, 400, 500, 600, 700, 800] },
    'Exo 2': { cat: 'Sem serifa', weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
    'Playfair Display': { cat: 'Serifa', weights: [400, 500, 600, 700, 800, 900] },
    'Merriweather': { cat: 'Serifa', weights: [300, 400, 500, 600, 700, 800, 900] },
    'Lora': { cat: 'Serifa', weights: [400, 500, 600, 700] },
    'DM Serif Display': { cat: 'Serifa', weights: [400] },
    'Cinzel': { cat: 'Serifa', weights: [400, 500, 600, 700, 800, 900] },
    'Crimson Pro': { cat: 'Serifa', weights: [200, 300, 400, 500, 600, 700, 800, 900] },
    'Cormorant Garamond': { cat: 'Serifa', weights: [300, 400, 500, 600, 700] },
    'Bebas Neue': { cat: 'Destaque', weights: [400] },
    'Anton': { cat: 'Destaque', weights: [400] },
    'Oswald': { cat: 'Destaque', weights: [200, 300, 400, 500, 600, 700] },
    'Righteous': { cat: 'Destaque', weights: [400] },
    'Bungee': { cat: 'Destaque', weights: [400] },
    'Archivo Black': { cat: 'Destaque', weights: [400] },
    'Russo One': { cat: 'Destaque', weights: [400] },
    'Orbitron': { cat: 'Destaque', weights: [400, 500, 600, 700, 800, 900] },
    'Audiowide': { cat: 'Destaque', weights: [400] },
    'Monoton': { cat: 'Destaque', weights: [400] },
    'Bangers': { cat: 'Destaque', weights: [400] },
    'Lobster': { cat: 'Destaque', weights: [400] },
    'Abril Fatface': { cat: 'Destaque', weights: [400] },
    'Black Ops One': { cat: 'Destaque', weights: [400] },
    'Pacifico': { cat: 'Manuscrita', weights: [400] },
    'Dancing Script': { cat: 'Manuscrita', weights: [400, 500, 600, 700] },
    'Caveat': { cat: 'Manuscrita', weights: [400, 500, 600, 700] },
    'Satisfy': { cat: 'Manuscrita', weights: [400] },
    'Great Vibes': { cat: 'Manuscrita', weights: [400] },
    'Permanent Marker': { cat: 'Manuscrita', weights: [400] },
    'Kalam': { cat: 'Manuscrita', weights: [300, 400, 700] },
    'Shadows Into Light': { cat: 'Manuscrita', weights: [400] },
    'Fredoka': { cat: 'Divertida', weights: [300, 400, 500, 600, 700] },
    'Comfortaa': { cat: 'Divertida', weights: [300, 400, 500, 600, 700] },
    'Baloo 2': { cat: 'Divertida', weights: [400, 500, 600, 700, 800] },
    'Luckiest Guy': { cat: 'Divertida', weights: [400] },
    'Creepster': { cat: 'Divertida', weights: [400] },
    'Chewy': { cat: 'Divertida', weights: [400] },
    'Press Start 2P': { cat: 'Pixel', weights: [400] },
    'VT323': { cat: 'Pixel', weights: [400] },
    'Silkscreen': { cat: 'Pixel', weights: [400, 700] },
    'Pixelify Sans': { cat: 'Pixel', weights: [400, 500, 600, 700] },
    'JetBrains Mono': { cat: 'Mono', weights: [100, 200, 300, 400, 500, 600, 700, 800] },
    'Fira Code': { cat: 'Mono', weights: [300, 400, 500, 600, 700] },
    'Space Mono': { cat: 'Mono', weights: [400, 700] },
    'IBM Plex Mono': { cat: 'Mono', weights: [100, 200, 300, 400, 500, 600, 700] },
};
export const ALL_FONTS = [...SYSTEM_FONTS, ...Object.keys(GOOGLE_FONTS)];
export const isGoogleFont = (family) => Object.prototype.hasOwnProperty.call(GOOGLE_FONTS, family);
/**
 * Peso que de fato existe na fonte, o mais perto do pedido. O bot e o gerador usam o
 * mesmo, para a prévia sair igual (e o navegador não inventar um negrito falso).
 */
export function nearestWeight(family, weight) {
    const ws = GOOGLE_FONTS[family]?.weights;
    if (!ws)
        return weight;
    return ws.reduce((best, w) => (Math.abs(w - weight) < Math.abs(best - weight) ? w : best), ws[0]);
}
/** Endereço do CSS do Google Fonts com todos os pesos das fontes pedidas. */
export function googleFontsCssUrl(families) {
    const params = families
        .filter(isGoogleFont)
        .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, '+')}:wght@${GOOGLE_FONTS[f].weights.join(';')}`);
    return `https://fonts.googleapis.com/css2?${params.join('&')}&display=swap`;
}
/** Fontes do Google usadas num conjunto de famílias (sem repetir). */
export const googleFontsIn = (families) => [...new Set([...families].filter(isGoogleFont))];