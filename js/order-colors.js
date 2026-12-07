import { flowerColorName, readPalette } from './color-palette.js';

const STUDIO_URL = 'https://victorious-cliff-01ec5cd0f.8.azurestaticapps.net/';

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
