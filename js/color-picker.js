import {
    DEFAULT_COLOR, FLOWER_COLORS, MAX_ACCENTS, WHEEL_HUES, flowerColorName, getBouquetAccents,
    getHarmony, normalizeHex, readPalette, wheelHueAt,
} from './color-palette.js';

const CUSTOM_COLOR = FLOWER_COLORS.ivory.hex;
const FLOWER_PRESETS = Object.values(FLOWER_COLORS);
const PALETTE_MODES = {
    bouquet: { heading: 'Suggested flower accents' },
    artist: { legend: ['Main', 'Complement', 'Split'] },
    triadic: { heading: 'Triadic accents', legend: ['Main', '', 'Accents'] },
    tetradic: { heading: 'Tetradic accents', legend: ['First pair', 'Second pair'] },
};
export function mountColorPicker(container, { id, palette = [], styleSelect, showHex = false, onChange = () => {} }) {
    const [initialMain, ...initialAccents] = readPalette(palette);
    let main;
    let accents = initialAccents;
    const suggestionRow = `
        <li>
            <span class="palette-chip" aria-hidden="true"></span>
            <span>
                <span class="palette-swatch-name" data-suggestion-label></span>
                ${showHex ? '<code class="palette-hex" data-suggestion-hex></code>' : ''}
            </span>
            <button type="button" class="palette-small-button">Add</button>
        </li>`;

    container.innerHTML = `
        <div class="palette-wheel-panel">
            <div class="palette-wheel" data-wheel aria-hidden="true">
                <div class="palette-wheel-center">
                    <span class="palette-center-swatch" data-center-swatch hidden></span>
                    <span data-wheel-color></span>
                    <span class="palette-center-family" data-wheel-family hidden></span>
                </div>
                <span class="palette-marker palette-marker-main" data-marker hidden></span>
                <span class="palette-marker palette-marker-complement" data-marker hidden></span>
                <span class="palette-marker palette-marker-split" data-marker hidden></span>
                <span class="palette-marker palette-marker-split" data-marker hidden></span>
            </div>
            <ul class="palette-legend" data-wheel-legend aria-hidden="true" hidden>
                <li><span></span><span data-legend-label></span></li>
                <li><span></span><span data-legend-label></span></li>
                <li><span></span><span data-legend-label></span></li>
            </ul>
        </div>
        <div class="palette-controls">
            <label class="palette-label" for="${id}-hue">Main flower color <span class="palette-required" aria-hidden="true">*</span></label>
            <div class="palette-color-inputs">
                <input type="color" data-main-color value="${DEFAULT_COLOR}" aria-label="Pick a custom main color">
                <select id="${id}-hue" data-wheel-hue required aria-describedby="${id}-help">
                    <option value="">Choose a color</option>
                    <option data-custom-option hidden disabled></option>
                    <optgroup label="Flower colors">
                        ${FLOWER_PRESETS.map(({ hex, name }) => `<option value="${hex}">${name}</option>`).join('')}
                    </optgroup>
                    ${['Primary', 'Secondary', 'Tertiary'].map(group => `
                        <optgroup label="${group} colors">
                            ${WHEEL_HUES.filter(hue => hue.group === group).map(hue => `
                                <option value="${hue.hex}">${hue.label}</option>`).join('')}
                        </optgroup>`).join('')}
                </select>
            </div>
            <p class="palette-help" id="${id}-help">Choose a named color, tap the wheel, or use the color picker.</p>
            ${showHex ? `
                <div class="palette-hex-control">
                    <label class="palette-label" for="${id}-hex">Main color HEX</label>
                    <input type="text" id="${id}-hex" data-main-hex autocomplete="off" spellcheck="false" autocapitalize="characters" placeholder="#B76E79">
                </div>` : ''}
            <p class="palette-help palette-neutral" data-neutral hidden>This shade has too little hue to show distinct accents. You can add a custom accent below.</p>
            <div class="palette-suggestions" data-palette-suggestions hidden>
                <h3></h3>
                <ul>${suggestionRow.repeat(MAX_ACCENTS)}</ul>
            </div>
            <div class="palette-suggestions" data-artist-suggestions hidden>
                <h3>Direct complement</h3>
                <ul>${suggestionRow}</ul>
                <h3>Split complements</h3>
                <ul>${suggestionRow.repeat(2)}</ul>
            </div>
            <div class="palette-accents">
                <div class="palette-accents-heading">
                    <h3>Selected accents</h3>
                    <span class="palette-help" data-accent-count></span>
                </div>
                <ul class="palette-picked" data-picked aria-label="Selected accents" hidden></ul>
                <details data-custom-accent>
                    <summary>Add a custom accent</summary>
                    <div class="palette-color-inputs">
                        <input type="color" data-accent-color value="${CUSTOM_COLOR}" aria-label="Pick a custom accent color">
                        <span class="palette-custom-name" data-accent-name></span>
                        <button type="button" class="palette-small-button" data-add-accent aria-label="Add custom accent">Add</button>
                    </div>
                </details>
                <p class="palette-help palette-status" role="status" data-palette-status></p>
            </div>
        </div>`;

    const find = selector => container.querySelector(selector);
    const wheel = find('[data-wheel]');
    const wheelHue = find('[data-wheel-hue]');
    const customOption = find('[data-custom-option]');
    const wheelLegend = find('[data-wheel-legend]');
    const legendLabels = [...wheelLegend.querySelectorAll('[data-legend-label]')];
    const mainColor = find('[data-main-color]');
    const hexInput = find('[data-main-hex]');
    const centerSwatch = find('[data-center-swatch]');
    const wheelColor = find('[data-wheel-color]');
    const wheelFamily = find('[data-wheel-family]');
    const markers = [...container.querySelectorAll('[data-marker]')];
    const neutral = find('[data-neutral]');
    const paletteSuggestions = find('[data-palette-suggestions]');
    const paletteHeading = paletteSuggestions.querySelector('h3');
    const paletteRows = [...paletteSuggestions.querySelectorAll('li')];
    const artistSuggestions = find('[data-artist-suggestions]');
    const artistRows = [...artistSuggestions.querySelectorAll('li')];
    const picked = find('[data-picked]');
    const accentCount = find('[data-accent-count]');
    const customAccent = find('[data-custom-accent]');
    const accentColor = find('[data-accent-color]');
    const accentName = find('[data-accent-name]');
    const status = find('[data-palette-status]');
    const getColors = () => main ? [main, ...accents] : [];
    const presets = new Set([...FLOWER_PRESETS, ...WHEEL_HUES].map(color => color.hex));

    const sectorSize = 360 / WHEEL_HUES.length;
    const stops = WHEEL_HUES.map(({ hex }, index) => `${hex} ${index * sectorSize}deg ${(index + 1) * sectorSize}deg`);
    wheel.style.backgroundImage = `conic-gradient(from ${-sectorSize / 2}deg, ${stops.join(', ')})`;

    function renderAccents() {
        picked.replaceChildren();
        for (const hex of accents) {
            const item = document.createElement('li');
            const swatch = document.createElement('span');
            const name = document.createElement('span');
            const remove = document.createElement('button');
            swatch.className = 'palette-chip';
            swatch.style.backgroundColor = hex;
            swatch.setAttribute('aria-hidden', 'true');
            name.className = 'palette-swatch-name';
            name.textContent = flowerColorName(hex);
            remove.type = 'button';
            remove.textContent = '×';
            remove.setAttribute('aria-label', `Remove ${name.textContent}`);
            remove.addEventListener('click', () => {
                const index = accents.indexOf(hex);
                accents.splice(index, 1);
                render();
                (picked.querySelectorAll('button')[Math.min(index, accents.length - 1)] ?? customAccent.querySelector('summary')).focus();
                status.textContent = `Removed ${name.textContent}.`;
            });
            const label = document.createElement('span');
            label.append(name);
            if (showHex) {
                const code = document.createElement('code');
                code.className = 'palette-hex';
                code.textContent = hex;
                label.append(code);
            }
            item.append(swatch, label, remove);
            picked.append(item);
        }
        picked.hidden = accents.length === 0;
        accentCount.textContent = `${accents.length} of ${MAX_ACCENTS}`;
    }

    function render() {
        const mode = styleSelect?.value ?? 'bouquet';
        const { heading, legend } = PALETTE_MODES[mode];
        const harmony = getHarmony(main, mode);
        const hasWheelAccents = mode !== 'bouquet';
        const options = hasWheelAccents ? harmony?.suggestions ?? [] : getBouquetAccents(main);
        const points = [{ angle: harmony?.angle, hex: main }, ...(hasWheelAccents ? options : [])];
        wheel.dataset.harmony = mode;
        centerSwatch.hidden = !main;
        centerSwatch.style.backgroundColor = main ?? '';
        wheelColor.textContent = main ? flowerColorName(main) : 'Pick a color';
        wheelLegend.hidden = !legend || options.length === 0;
        for (const [index, label] of legendLabels.entries()) {
            label.textContent = legend?.[index] ?? '';
            label.parentElement.hidden = !label.textContent;
        }
        wheelFamily.hidden = !hasWheelAccents || !harmony?.family;
        wheelFamily.textContent = wheelFamily.hidden ? '' : `${harmony.family} family`;
        for (const [index, marker] of markers.entries()) {
            const point = points[index];
            marker.hidden = point?.angle == null;
            if (marker.hidden) continue;
            const radians = point.angle * Math.PI / 180;
            marker.style.left = `${50 + Math.sin(radians) * 40}%`;
            marker.style.top = `${50 - Math.cos(radians) * 40}%`;
            marker.style.backgroundColor = point.hex;
            marker.dataset.hex = point.hex;
            const name = flowerColorName(point.hex);
            marker.title = index === 0 ? name : `Add ${name} as an accent`;
        }
        neutral.hidden = !hasWheelAccents || !harmony || options.length > 0;
        paletteSuggestions.hidden = !heading || options.length === 0;
        paletteHeading.textContent = heading ?? '';
        artistSuggestions.hidden = Boolean(heading) || options.length === 0;
        renderSuggestions(heading ? paletteRows : artistRows, options);
        renderAccents();
        onChange(getColors());
    }

    function renderSuggestions(rows, options) {
        rows.forEach((row, index) => {
            const swatch = options[index];
            row.hidden = !swatch;
            if (!swatch) return;
            const { hex } = swatch;
            const name = flowerColorName(hex);
            const button = row.querySelector('button');
            const added = accents.includes(hex);
            row.querySelector('.palette-chip').style.backgroundColor = hex;
            row.querySelector('[data-suggestion-label]').textContent = name;
            if (showHex) row.querySelector('[data-suggestion-hex]').textContent = hex;
            button.textContent = added ? 'Added' : 'Add';
            button.setAttribute('aria-label', added ? `${name} added` : `Add ${name}`);
            button.setAttribute('aria-disabled', String(added || accents.length >= MAX_ACCENTS));
            button.dataset.hex = hex;
        });
    }

    function setMain(value, updateHex = true) {
        main = normalizeHex(value);
        if (main) mainColor.value = main;
        const isCustom = Boolean(main && !presets.has(main));
        customOption.hidden = !isCustom;
        customOption.disabled = !isCustom;
        customOption.value = isCustom ? main : 'custom';
        customOption.textContent = isCustom ? flowerColorName(main) : '';
        wheelHue.value = main ?? '';
        status.textContent = '';
        if (hexInput) {
            if (updateHex) hexInput.value = main ?? '';
            const invalidHex = Boolean(hexInput.value.trim() && !main);
            hexInput.setAttribute('aria-invalid', String(invalidHex));
            if (invalidHex) status.textContent = 'Enter a six-digit HEX code.';
        }
        if (main && accents.includes(main)) {
            accents = accents.filter(hex => hex !== main);
            status.textContent = `${flowerColorName(main)} is now the main color.`;
        }
        render();
    }

    function addAccent(value) {
        const hex = normalizeHex(value);
        if (!hex) return;
        const name = flowerColorName(hex);
        if (!main) {
            status.textContent = 'Choose a main color first.';
            wheelHue.focus();
        } else if (hex === main || accents.includes(hex)) {
            status.textContent = `${name} is already in your palette.`;
        } else if (accents.length >= MAX_ACCENTS) {
            status.textContent = 'Remove an accent before adding another.';
        } else {
            accents.push(hex);
            render();
            status.textContent = `Added ${name} as accent ${accents.length}.`;
        }
    }

    const updateAccentName = () => { accentName.textContent = flowerColorName(accentColor.value); };
    for (const event of ['input', 'change']) {
        mainColor.addEventListener(event, () => { if (normalizeHex(mainColor.value) !== main) setMain(mainColor.value); });
        accentColor.addEventListener(event, updateAccentName);
    }
    wheelHue.addEventListener('change', () => setMain(wheelHue.value));
    hexInput?.addEventListener('input', () => setMain(hexInput.value, false));
    hexInput?.addEventListener('change', () => { if (main) hexInput.value = main; });
    styleSelect?.addEventListener('change', render);
    wheel.addEventListener('click', event => {
        const marker = event.target.closest('[data-marker]');
        if (marker) {
            if (marker !== markers[0]) addAccent(marker.dataset.hex);
            return;
        }
        const box = wheel.getBoundingClientRect();
        const x = event.clientX - box.left - box.width / 2;
        const y = event.clientY - box.top - box.height / 2;
        const distance = Math.hypot(x, y) / box.width;
        if (distance < 0.3 || distance > 0.5) return;
        setMain(wheelHueAt(Math.atan2(x, -y) * 180 / Math.PI).hex);
    });
    for (const row of [...paletteRows, ...artistRows]) {
        const button = row.querySelector('button');
        button.addEventListener('click', () => {
            if (button.getAttribute('aria-disabled') !== 'true') addAccent(button.dataset.hex);
        });
    }
    find('[data-add-accent]').addEventListener('click', () => addAccent(accentColor.value));
    updateAccentName();
    setMain(initialMain ?? '');

    return {
        getColors,
        reset() {
            accents = [];
            customAccent.open = false;
            accentColor.value = CUSTOM_COLOR;
            updateAccentName();
            mainColor.value = DEFAULT_COLOR;
            setMain('');
        },
    };
}
