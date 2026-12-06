export const MAX_ACCENTS = 3;
export const DEFAULT_COLOR = '#B76E79';
export const STUDIO_URL = 'https://packerglenn.github.io/candle-color-mixer/';

export const FLOWER_COLORS = {
    dustyRose: { name: 'Dusty Rose', hex: DEFAULT_COLOR },
    blush: { name: 'Blush Pink', hex: '#E9B5BD' },
    burgundy: { name: 'Burgundy', hex: '#792B46' },
    ivory: { name: 'Ivory', hex: '#F5ECDD' },
    peach: { name: 'Peach', hex: '#F0AC91' },
    buttercream: { name: 'Buttercream', hex: '#F5DF9D' },
    plum: { name: 'Plum', hex: '#70476E' },
    lavender: { name: 'Lavender', hex: '#B0A0CE' },
    lilac: { name: 'Lilac', hex: '#CCAFE0' },
    bluebell: { name: 'Bluebell Blue', hex: '#819ECF' },
    white: { name: 'White', hex: '#FFFFFF' },
};

// Bouquet accents use combinations from the collection, including Woodland Rose,
// Golden Rose, Meadow Daisy, and Bluebell Cream. The fourth choice covers repeats.
const BOUQUET_ACCENTS = {
    Red: ['blush', 'burgundy', 'ivory', 'peach'],
    'Red-orange': ['peach', 'ivory', 'burgundy', 'blush'],
    Orange: ['peach', 'buttercream', 'burgundy', 'ivory'],
    'Yellow-orange': ['buttercream', 'peach', 'ivory', 'plum'],
    Yellow: ['plum', 'lavender', 'buttercream', 'ivory'],
    'Yellow-green': ['ivory', 'buttercream', 'peach', 'blush'],
    Green: ['ivory', 'blush', 'lavender', 'peach'],
    'Blue-green': ['ivory', 'blush', 'bluebell', 'buttercream'],
    Blue: ['buttercream', 'bluebell', 'ivory', 'lavender'],
    'Blue-violet': ['lavender', 'bluebell', 'buttercream', 'ivory'],
    Violet: ['lilac', 'plum', 'ivory', 'lavender'],
    'Red-violet': ['blush', 'burgundy', 'ivory', 'plum'],
    neutral: ['blush', 'bluebell', 'buttercream', 'ivory'],
};

const FLOWER_NAMES = new Map(Object.values(FLOWER_COLORS).map(({ hex, name }) => [hex, name]));

const SECTOR_ANGLE = 30;
const HARMONY_OFFSETS = {
    artist: [6, 5, 7],
    triadic: [4, 8],
    // The main hue and its opposite, then a second pair two sectors away.
    tetradic: [6, 2, 8],
};

// The Mont Marte dial uses 12 named RYB sectors. Use sRGB hue anchors for those
// families so a screen color can be assigned to a sector without changing its HEX.
const HUES = [
    ['Red', 0], ['Red-orange', 15], ['Orange', 30], ['Yellow-orange', 45],
    ['Yellow', 60], ['Yellow-green', 90], ['Green', 120], ['Blue-green', 170],
    ['Blue', 240], ['Blue-violet', 255], ['Violet', 275], ['Red-violet', 320],
];

export function normalizeHex(value) {
    const match = /^#?([0-9a-f]{6})$/i.exec(String(value ?? '').trim());
    return match ? `#${match[1].toUpperCase()}` : null;
}

function toHsl(hex) {
    const channels = [1, 3, 5].map(offset => Number.parseInt(hex.slice(offset, offset + 2), 16) / 255);
    const [red, green, blue] = channels;
    const max = Math.max(...channels);
    const min = Math.min(...channels);
    const chroma = max - min;
    const lightness = (max + min) / 2;
    if (chroma === 0) return { hue: 0, saturation: 0, lightness, chroma };

    let sector;
    if (max === red) sector = (green - blue) / chroma;
    else if (max === green) sector = (blue - red) / chroma + 2;
    else sector = (red - green) / chroma + 4;

    return {
        hue: wrapAngle(sector * 60),
        saturation: chroma / (1 - Math.abs(2 * lightness - 1)),
        lightness,
        chroma,
    };
}

function fromHsl(hue, saturation, lightness) {
    const chroma = saturation * (1 - Math.abs(2 * lightness - 1));
    const sector = hue / 60;
    const second = chroma * (1 - Math.abs(sector % 2 - 1));
    const channels = [
        [chroma, second, 0], [second, chroma, 0], [0, chroma, second],
        [0, second, chroma], [second, 0, chroma], [chroma, 0, second],
    ][Math.floor(sector)];
    const offset = lightness - chroma / 2;
    const hex = channels.map(channel => Math.round((channel + offset) * 255).toString(16).padStart(2, '0'));
    return `#${hex.join('').toUpperCase()}`;
}

export const WHEEL_HUES = HUES.map(([label, hue], index) => ({
    label,
    hue,
    angle: index * SECTOR_ANGLE,
    hex: fromHsl(hue, 0.58, 0.55),
    group: index % 4 === 0 ? 'Primary' : index % 2 === 0 ? 'Secondary' : 'Tertiary',
}));

function wrapAngle(angle) {
    return (angle % 360 + 360) % 360;
}

function closestWheelHue(hue) {
    let closest = WHEEL_HUES[0];
    let smallestDistance = Infinity;
    for (const sector of WHEEL_HUES) {
        const difference = Math.abs(hue - sector.hue);
        const distance = Math.min(difference, 360 - difference);
        if (distance < smallestDistance) {
            closest = sector;
            smallestDistance = distance;
        }
    }
    return closest;
}

export function wheelHueAt(angle) {
    return WHEEL_HUES[Math.round(wrapAngle(angle) / SECTOR_ANGLE) % WHEEL_HUES.length];
}

export function flowerColorName(value) {
    const hex = normalizeHex(value);
    if (!hex) return '';
    const knownName = FLOWER_NAMES.get(hex) ?? WHEEL_HUES.find(sector => sector.hex === hex)?.label;
    if (knownName) return knownName;

    const { hue, saturation, lightness, chroma } = toHsl(hex);
    if (chroma < 0.08) {
        if (lightness >= 0.95) return 'White';
        if (lightness >= 0.88) return saturation > 0 ? 'Ivory' : 'Soft White';
        if (lightness <= 0.08) return 'Near Black';
        if (lightness <= 0.36) return 'Charcoal';
        return lightness >= 0.65 ? 'Light Gray' : 'Gray';
    }

    const { label } = closestWheelHue(hue);
    const family = { 'Red-orange': 'Coral', 'Blue-green': 'Teal', 'Red-violet': 'Magenta' }[label] ?? label;
    if (family === 'Red' && lightness > 0.65) return lightness > 0.82 ? 'Pale Pink' : 'Rose Pink';
    if (family === 'Violet' && lightness > 0.66) return 'Lavender';
    if (lightness > 0.74) return `Pale ${family}`;
    if (lightness < 0.34) return `Deep ${family}`;
    return saturation < 0.42 ? `Muted ${family}` : family;
}

export function getBouquetAccents(value) {
    const hex = normalizeHex(value);
    if (!hex) return [];
    const { hue, chroma } = toHsl(hex);
    const family = chroma < 0.08 ? 'neutral' : closestWheelHue(hue).label;
    return BOUQUET_ACCENTS[family]
        .map(key => FLOWER_COLORS[key])
        .filter(swatch => swatch.hex !== hex)
        .slice(0, MAX_ACCENTS);
}

export function getHarmony(value, mode = 'artist') {
    const hex = normalizeHex(value);
    if (!hex) return null;

    const { hue, saturation, lightness } = toHsl(hex);
    if (saturation === 0) return { angle: null, family: null, suggestions: [] };

    const base = closestWheelHue(hue);
    const offsets = Object.hasOwn(HARMONY_OFFSETS, mode) ? HARMONY_OFFSETS[mode] : HARMONY_OFFSETS.artist;
    const suggestions = offsets.map(offset => {
        const sector = wheelHueAt(base.angle + offset * SECTOR_ANGLE);
        return {
            angle: sector.angle,
            family: sector.label,
            hex: fromHsl(sector.hue, saturation, lightness),
        };
    });

    // Near neutral, rounding to 8-bit RGB can turn an intended hue into a different family.
    const hasDistinctHues = suggestions.every(suggestion => {
        const rounded = toHsl(suggestion.hex);
        return rounded.saturation > 0 && closestWheelHue(rounded.hue).label === suggestion.family;
    });
    return { angle: base.angle, family: base.label, suggestions: hasDistinctHues ? suggestions : [] };
}

export function readPalette(values) {
    const main = normalizeHex(values[0]);
    if (!main) return [];

    const colors = new Set([main]);
    for (const value of values.slice(1)) {
        const hex = normalizeHex(value);
        if (hex) colors.add(hex);
        if (colors.size === 1 + MAX_ACCENTS) break;
    }
    return [...colors];
}

export function createOrderLink(orderPage, palette) {
    const url = new URL(orderPage);
    for (const hex of readPalette(palette)) url.searchParams.append('color', hex.slice(1));
    url.hash = 'contact';
    return url;
}

export function studioLinkFor(hex, studioPage = STUDIO_URL, fragrance) {
    const studioUrl = new URL(studioPage);
    const query = new URLSearchParams({ hex: hex.slice(1) });
    if (fragrance) query.set('fragrance', fragrance);
    studioUrl.hash = `/batch/new?${query}`;
    return studioUrl;
}

export function formatOrderColors(palette, studioPage, fragrance) {
    return readPalette(palette).map((hex, index) => {
        const label = index === 0 ? 'Main color' : `Accent ${index}`;
        return `${label}: ${flowerColorName(hex)} (${hex})\nWax Color Studio: ${studioLinkFor(hex, studioPage, fragrance).href}\n`;
    }).join('');
}
