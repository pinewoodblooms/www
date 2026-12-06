import assert from 'node:assert/strict';
import test from 'node:test';
import { WHEEL_HUES, createOrderLink, formatOrderColors, getHarmony, normalizeHex, readPalette, wheelHueAt } from '../js/color-palette.js';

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

test('neutral colors and shades whose hex rounding would change the complement families have no suggestions', () => {
    for (const hex of ['#FFFFFF', '#000000', '#808080']) {
        assert.deepEqual(getHarmony(hex), { angle: null, family: null, suggestions: [] });
    }
    assert.deepEqual(getHarmony('#000001').suggestions, []);
    assert.equal(getHarmony('#bad'), null);
});

test('shared palettes keep the main color and cap unique, validated accents at three', () => {
    assert.deepEqual(readPalette(['000000', '#000000', 'bad', 'ABABAB', '434343', '121212', '123456']), [
        '#000000', '#ABABAB', '#434343', '#121212',
    ]);
    assert.deepEqual(readPalette(['bad', 'FFFFFF']), []);
    assert.deepEqual(readPalette([]), []);
});

test('standalone-to-form links and email links preserve exact HEX codes', () => {
    const palette = ['#B76E79', '#76B76E', '#112233'];
    const link = createOrderLink('https://example.com/project/', palette);
    assert.equal(link.href, 'https://example.com/project/?color=B76E79&color=76B76E&color=112233#contact');
    assert.deepEqual(readPalette(link.searchParams.getAll('color')), palette);
    assert.equal(formatOrderColors(palette), [
        'Main color: #B76E79',
        'Wax Color Studio: https://packerglenn.github.io/candle-color-mixer/#/batch/new?hex=B76E79',
        'Accent 1: #76B76E',
        'Wax Color Studio: https://packerglenn.github.io/candle-color-mixer/#/batch/new?hex=76B76E',
        'Accent 2: #112233',
        'Wax Color Studio: https://packerglenn.github.io/candle-color-mixer/#/batch/new?hex=112233',
        '',
    ].join('\n'));
});
