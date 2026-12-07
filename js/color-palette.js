import { BOUQUET_CATALOG } from './bouquet-catalog.js';

export const MAX_ACCENTS = 3;
export const DEFAULT_COLOR = BOUQUET_CATALOG.swatches['dusty-rose'].hex;

const SWATCHES = Object.fromEntries(Object.entries(BOUQUET_CATALOG.swatches)
    .map(([id, swatch]) => [id, { id, ...swatch }]));
const SWATCHES_BY_HEX = new Map(Object.values(SWATCHES).map(swatch => [swatch.hex, swatch]));
const PRESET_KEYS = { 'dusty-rose': 'dustyRose', 'blush-pink': 'blush', 'bluebell-blue': 'bluebell' };
export const FLOWER_COLORS = Object.fromEntries([...SWATCHES_BY_HEX.values()]
    .filter(swatch => swatch.source === 'site-preset')
    .map(({ id, name, hex }) => [PRESET_KEYS[id] ?? id, { name, hex }]));

const SECTOR_ANGLE = 30;
const HARMONY_OFFSETS = {
    artist: [6, 5, 7],
    analogous: [-1, 1],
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

const { palettesByMain, themes, neutralAnchors } = BOUQUET_CATALOG;
const neutralIds = new Set(Object.values(neutralAnchors));
const chromaticAnchors = Object.keys(palettesByMain)
    .filter(id => !neutralIds.has(id))
    .map(id => ({ id, ...toHsl(BOUQUET_CATALOG.swatches[id].hex) }));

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
    const knownName = SWATCHES_BY_HEX.get(hex)?.name ?? WHEEL_HUES.find(sector => sector.hex === hex)?.label;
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

export function getBouquetSwatch(value) {
    return SWATCHES_BY_HEX.get(normalizeHex(value)) ?? null;
}

function bouquetAnchor(hex) {
    const exact = SWATCHES_BY_HEX.get(hex)?.id;
    if (exact && Object.hasOwn(palettesByMain, exact)) return exact;

    const { hue, lightness, chroma, saturation } = toHsl(hex);
    if (chroma < 0.08) {
        if (lightness < 0.46) return neutralAnchors.dark;
        const warm = chroma >= 0.02 && hue >= 15 && hue <= 75;
        return warm ? neutralAnchors.warmLight : neutralAnchors.light;
    }

    // Favor hue, while allowing lighter pinks and deeper reds to use different palettes.
    let best;
    let bestDistance = Infinity;
    for (const anchor of chromaticAnchors) {
        const hueGap = Math.abs(hue - anchor.hue);
        const distance = (Math.min(hueGap, 360 - hueGap) / 45) ** 2
            + ((lightness - anchor.lightness) * 2.5) ** 2
            + ((saturation - anchor.saturation) * 0.65) ** 2;
        if (distance < bestDistance) {
            best = anchor.id;
            bestDistance = distance;
        }
    }
    return best;
}

export function getBouquetPalettes(value) {
    const hex = normalizeHex(value);
    if (!hex) return [];
    const anchor = bouquetAnchor(hex);
    return Object.entries(palettesByMain[anchor]).map(([themeId, palette]) => ({
        id: `${anchor}:${themeId}`,
        themeId,
        ...themes[themeId],
        status: palette.status ?? BOUQUET_CATALOG.status,
        accents: palette.accentSwatchIds
            .map(id => SWATCHES[id])
            .filter(swatch => swatch.hex !== hex),
    }));
}

export function getHarmony(value, mode = 'artist') {
    const hex = normalizeHex(value);
    if (!hex) return null;

    const { hue, saturation, lightness } = toHsl(hex);
    const base = saturation === 0 ? null : closestWheelHue(hue);
    if (mode === 'monochromatic') {
        // Keep the hue and saturation and move the lightness toward white or black.
        const values = [lightness + (1 - lightness) * 0.35, lightness * 0.65];
        const shades = new Set(values.map(value => fromHsl(hue, saturation, value)));
        shades.delete(hex);
        return {
            angle: base?.angle ?? null,
            family: base?.label ?? null,
            suggestions: [...shades].map(shade => ({
                hex: shade,
                angle: null,
                family: base?.label ?? null,
            })),
        };
    }
    if (!base) return { angle: null, family: null, suggestions: [] };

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
