import assert from 'node:assert/strict';
import test from 'node:test';
import { BOUQUET_CATALOG } from '../js/bouquet-catalog.js';
import {
    FLOWER_COLORS, WHEEL_HUES, flowerColorName, getBouquetPalettes, getBouquetSwatch, getHarmony,
    normalizeHex, readPalette, wheelHueAt,
} from '../js/color-palette.js';
import { formatOrderColors } from '../js/order-colors.js';

test('HEX inputs keep the exact RGB channels and reject invalid values', () => {
    assert.equal(normalizeHex('  a42f7d '), '#A42F7D');
    assert.equal(normalizeHex('#000001'), '#000001');
    for (const invalid of ['', '#FC0', 'rgb(0,0,0)', '#353534FF', '<red>', null]) {
        assert.equal(normalizeHex(invalid), null);
    }
});

test('all 12 Mont Marte hue families pair with the opposite sector and its neighbors', () => {
    assert.deepEqual(WHEEL_HUES.filter(hue => hue.group === 'Primary').map(hue => hue.label), ['Red', 'Yellow', 'Blue']);
    assert.deepEqual(WHEEL_HUES.filter(hue => hue.group === 'Secondary').map(hue => hue.label), ['Orange', 'Green', 'Violet']);
    for (const [target, complement] of [
        ['#FF0000', '#00FF00'], ['#FFFF00', '#9500FF'], ['#0000FF', '#FF8000'],
    ]) {
        assert.equal(getHarmony(target).suggestions[0].hex, complement);
    }
    const expectedPairs = [
        ['Red', 'Green', 'Yellow-green', 'Blue-green'],
        ['Red-orange', 'Blue-green', 'Green', 'Blue'],
        ['Orange', 'Blue', 'Blue-green', 'Blue-violet'],
        ['Yellow-orange', 'Blue-violet', 'Blue', 'Violet'],
        ['Yellow', 'Violet', 'Blue-violet', 'Red-violet'],
        ['Yellow-green', 'Red-violet', 'Violet', 'Red'],
        ['Green', 'Red', 'Red-violet', 'Red-orange'],
        ['Blue-green', 'Red-orange', 'Red', 'Orange'],
        ['Blue', 'Orange', 'Red-orange', 'Yellow-orange'],
        ['Blue-violet', 'Yellow-orange', 'Orange', 'Yellow'],
        ['Violet', 'Yellow', 'Yellow-orange', 'Yellow-green'],
        ['Red-violet', 'Yellow-green', 'Yellow', 'Green'],
    ];
    assert.deepEqual(WHEEL_HUES.map(hue => hue.label), expectedPairs.map(([name]) => name));
    for (const [name, ...expectedFamilies] of expectedPairs) {
        const hue = WHEEL_HUES.find(color => color.label === name);
        const harmony = getHarmony(hue.hex);
        assert.equal(harmony.family, name);
        assert.equal(harmony.angle, hue.angle);
        assert.deepEqual(harmony.suggestions.map(suggestion => suggestion.family), expectedFamilies);
        assert.deepEqual(harmony.suggestions.map(suggestion => wheelHueAt(suggestion.angle).label), expectedFamilies);
        assert.deepEqual(harmony.suggestions.map(suggestion => getHarmony(suggestion.hex).family), expectedFamilies);
    }
});

test('a custom HEX uses its closest family and generates shades of the expected hue families', () => {
    const harmony = getHarmony('#B76E79');
    assert.equal(harmony.family, 'Red');
    assert.equal(harmony.angle, 0);
    assert.deepEqual(harmony.suggestions.map(color => color.hex), ['#6EB76E', '#93B76E', '#6EB7AB']);
    const offsets = harmony.suggestions.map(color => (color.angle - harmony.angle + 360) % 360);
    assert.deepEqual(offsets, [180, 150, 210]);
    assert.equal(getHarmony('#FF0010').family, 'Red');
    assert.equal(getHarmony('#FF0066').family, 'Red-violet');
    assert.equal(wheelHueAt(-30).label, 'Red-violet');
    assert.equal(wheelHueAt(359).label, 'Red');
    assert.equal(wheelHueAt(420).label, 'Orange');
});

test('triadic accents form three equally spaced hues and tetradic accents form two opposite pairs', () => {
    for (const hue of WHEEL_HUES) {
        const triad = getHarmony(hue.hex, 'triadic');
        assert.deepEqual(triad.suggestions.map(color => (color.angle - triad.angle + 360) % 360), [120, 240]);
        assert.equal(new Set([hue.hex, ...triad.suggestions.map(color => color.hex)]).size, 3);

        const tetrad = getHarmony(hue.hex, 'tetradic');
        const [firstOpposite, secondHue, secondOpposite] = tetrad.suggestions;
        assert.equal((firstOpposite.angle - tetrad.angle + 360) % 360, 180);
        assert.equal((secondOpposite.angle - secondHue.angle + 360) % 360, 180);
        assert.equal(new Set([hue.hex, ...tetrad.suggestions.map(color => color.hex)]).size, 4);
        for (const accent of [...triad.suggestions, ...tetrad.suggestions]) {
            assert.equal(getHarmony(accent.hex).family, accent.family);
        }
    }
    assert.deepEqual(getHarmony('#FF0000', 'triadic').suggestions.map(color => color.family), ['Yellow', 'Blue']);
    assert.deepEqual(getHarmony('#FF8000', 'tetradic').suggestions.map(color => color.family), ['Blue', 'Yellow', 'Violet']);
});

test('neutral colors and shades whose hex rounding would change the complement families have no suggestions', () => {
    for (const hex of ['#FFFFFF', '#000000', '#808080']) {
        assert.deepEqual(getHarmony(hex), { angle: null, family: null, suggestions: [] });
    }
    assert.deepEqual(getHarmony('#000001').suggestions, []);
    assert.deepEqual(getHarmony('#808080', 'triadic').suggestions, []);
    assert.deepEqual(getHarmony('#000001', 'tetradic').suggestions, []);
    assert.equal(getHarmony('#bad'), null);
});

test('shared palettes keep the main color and cap unique, validated accents at three', () => {
    assert.deepEqual(readPalette(['000000', '#000000', 'bad', 'ABABAB', '434343', '121212', '123456']), [
        '#000000', '#ABABAB', '#434343', '#121212',
    ]);
    assert.deepEqual(readPalette(['bad', 'FFFFFF']), []);
    assert.deepEqual(readPalette([]), []);
});

test('each preset, wheel sector and accent reused as a main gets three valid bouquet choices', () => {
    const swatches = Object.values(BOUQUET_CATALOG.swatches);
    assert.equal(Object.keys(FLOWER_COLORS).length, 11);
    assert.equal(new Set(swatches.map(color => color.hex)).size, swatches.length);
    for (const { hex } of [...swatches, ...WHEEL_HUES]) {
        const choices = getBouquetPalettes(hex);
        assert.equal(choices.length, 3, hex);
        assert.equal(new Set(choices.map(choice => choice.themeId)).size, 3, hex);
        assert.equal(new Set(choices.map(choice => choice.accents.map(color => color.id).sort().join(','))).size, 3, hex);
        for (const { accents } of choices) {
            assert.ok(accents.length === 2 || accents.length === 3, hex);
            assert.equal(new Set(accents.map(color => color.hex)).size, accents.length, hex);
            assert.ok(accents.every(color => normalizeHex(color.hex) === color.hex && color.hex !== hex), hex);
        }
    }
    assert.deepEqual(getBouquetPalettes('not a color'), []);
});

test('bouquet matching considers tone, gives neutrals separate anchors and keeps green intentional', () => {
    const anchor = hex => getBouquetPalettes(hex)[0].id.split(':')[0];
    assert.equal(anchor('#FF0000'), 'bright-red');
    assert.equal(anchor('#F8C3CA'), 'blush-pink');
    assert.equal(anchor('#4A151C'), 'burgundy');
    assert.equal(anchor('#FFFFFF'), 'white');
    assert.equal(anchor('#F8F4ED'), 'ivory');
    assert.equal(anchor('#2A2A2A'), 'charcoal');
    assert.equal(anchor('#4ACFB9'), 'teal');
    assert.equal(anchor('#CF6B4A'), 'coral');
    assert.ok(getBouquetPalettes('#FF0000').flatMap(theme => theme.accents)
        .every(color => !color.id.endsWith('-green')));
    assert.ok(getBouquetPalettes('#00FF00')[0].accents.some(color => color.id === 'olive-green'));
    assert.deepEqual(getBouquetPalettes('#FFFF00').find(theme => theme.themeId === 'fresh-contrast').accents
        .map(color => color.name), ['Plum', 'Lavender', 'Ivory']);
    assert.equal(getBouquetSwatch('ac819b').id, 'mauve');
    assert.equal(flowerColorName('#AC819B'), 'Mauve');
    assert.equal(flowerColorName('#B76E79'), 'Dusty Rose');
    assert.equal(flowerColorName('#112233'), 'Deep Blue');
});

test('the customer palette and shop email preserve exact colors and the selected fragrance', () => {
    const palette = ['#B76E79', '#E9B5BD', '#112233'];
    assert.equal(formatOrderColors(palette, undefined, 'Beach Sage'), [
        'Main color: Dusty Rose (#B76E79)',
        'Wax Color Studio: https://victorious-cliff-01ec5cd0f.8.azurestaticapps.net/#/batch/new?hex=B76E79&fragrance=Beach+Sage',
        'Accent 1: Blush Pink (#E9B5BD)',
        'Wax Color Studio: https://victorious-cliff-01ec5cd0f.8.azurestaticapps.net/#/batch/new?hex=E9B5BD&fragrance=Beach+Sage',
        'Accent 2: Deep Blue (#112233)',
        'Wax Color Studio: https://victorious-cliff-01ec5cd0f.8.azurestaticapps.net/#/batch/new?hex=112233&fragrance=Beach+Sage',
        '',
    ].join('\n'));
});
