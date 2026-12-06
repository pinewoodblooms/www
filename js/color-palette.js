export const MAX_ACCENTS = 3;
export const DEFAULT_COLOR = '#B76E79';
export const STUDIO_URL = 'https://packerglenn.github.io/candle-color-mixer/';

const SECTOR_ANGLE = 30;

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
    if (chroma === 0) return { hue: 0, saturation: 0, lightness };

    let sector;
    if (max === red) sector = (green - blue) / chroma;
    else if (max === green) sector = (blue - red) / chroma + 2;
    else sector = (red - green) / chroma + 4;

    return {
        hue: wrapAngle(sector * 60),
        saturation: chroma / (1 - Math.abs(2 * lightness - 1)),
        lightness,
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

export function getHarmony(value) {
    const hex = normalizeHex(value);
    if (!hex) return null;

    const { hue, saturation, lightness } = toHsl(hex);
    if (saturation === 0) return { angle: null, family: null, suggestions: [] };

    const base = closestWheelHue(hue);
    const suggestions = [
        ['Complement', 180], ['Split complement 1', 150], ['Split complement 2', 210],
    ].map(([label, offset]) => {
        const sector = wheelHueAt(base.angle + offset);
        return {
            label,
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

export function studioLinkFor(hex, studioPage = STUDIO_URL) {
    const studioUrl = new URL(studioPage);
    studioUrl.hash = `/batch/new?hex=${hex.slice(1)}`;
    return studioUrl;
}

export function formatOrderColors(palette, studioPage) {
    return readPalette(palette).map((hex, index) => {
        const label = index === 0 ? 'Main color' : `Accent ${index}`;
        return `${label}: ${hex}\nWax Color Studio: ${studioLinkFor(hex, studioPage).href}\n`;
    }).join('');
}
