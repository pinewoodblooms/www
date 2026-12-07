import {
    DEFAULT_COLOR, FLOWER_COLORS, MAX_ACCENTS, WHEEL_HUES, flowerColorName, getBouquetPalettes,
    getHarmony, normalizeHex, readPalette, wheelHueAt,
} from './color-palette.js';

const CUSTOM_COLOR = FLOWER_COLORS.ivory.hex;
const FLOWER_PRESETS = Object.values(FLOWER_COLORS);
export const PALETTE_MODES = {
    bouquet: {
        name: 'Bouquet accents',
        description: 'Explore three bouquet themes for your main color, then add the accents you like.',
    },
    artist: {
        name: 'Artist’s wheel',
        description: 'Shows the hue opposite your main color and the two hues on either side of that opposite.',
        legend: ['Main', 'Complement', 'Split'],
    },
    monochromatic: {
        name: 'Monochromatic',
        description: 'Uses lighter and deeper versions of your main color for a palette in one color family.',
        heading: 'Monochromatic accents',
    },
    analogous: {
        name: 'Analogous',
        description: 'Pairs your main color with the hues on either side of it on the wheel.',
        heading: 'Analogous accents',
        legend: ['Main', '', 'Accents'],
    },
    triadic: {
        name: 'Triadic',
        description: 'Combines your main hue with two others equally spaced around the wheel.',
        heading: 'Triadic accents',
        legend: ['Main', '', 'Accents'],
    },
    tetradic: {
        name: 'Tetradic',
        description: 'Uses two pairs of opposite hues, including your main color and its complement.',
        heading: 'Tetradic accents',
        legend: ['First pair', 'Second pair'],
    },
};

function presetOption(hex, label) {
    return `<option value="${hex}" style="--palette-option-color: ${hex}">${label}</option>`;
}

export function mountColorPicker(container, {
    id, palette = [], bouquetThemeId = '', styleSelect, showHex = false, onChange = () => {},
}) {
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
            <button type="button" class="palette-small-button">+ Add</button>
        </li>`;
    const themeCard = index => `
        <button class="palette-theme" type="button" data-bouquet-theme
            aria-labelledby="${id}-theme-${index}" aria-describedby="${id}-theme-help-${index}" aria-pressed="false">
            <span class="palette-theme-text">
                <strong id="${id}-theme-${index}" data-theme-name></strong>
                <span id="${id}-theme-help-${index}" data-theme-description></span>
            </span>
            <span class="palette-theme-swatches" aria-hidden="true">
                ${'<span></span>'.repeat(MAX_ACCENTS)}
            </span>
        </button>`;

    container.innerHTML = `
        <section aria-labelledby="${id}-choose">
            <h2 class="palette-section-title" id="${id}-choose">Choose a main color</h2>
            <div class="palette-input-grid">
                <div class="palette-color-controls">
                    <label class="palette-label" for="${id}-hue">Flower color presets <span class="palette-required" aria-hidden="true">*</span></label>
                    <div class="palette-preset">
                        <span class="palette-chip palette-preset-chip" data-preset-chip aria-hidden="true" hidden></span>
                        <select id="${id}-hue" data-wheel-hue required>
                            <option value="">Choose a color</option>
                            <option data-custom-option hidden disabled></option>
                            <optgroup label="Flower colors">
                                ${FLOWER_PRESETS.map(({ hex, name }) => presetOption(hex, name)).join('')}
                            </optgroup>
                            ${['Primary', 'Secondary', 'Tertiary'].map(group => `<optgroup label="${group} colors">
                                ${WHEEL_HUES.filter(hue => hue.group === group).map(({ hex, label }) => presetOption(hex, label)).join('')}
                            </optgroup>`).join('')}
                        </select>
                    </div>
                    ${showHex ? `
                        <div class="palette-hex-control">
                            <label class="palette-label" for="${id}-hex">Main color HEX</label>
                            <input type="text" id="${id}-hex" data-main-hex autocomplete="off" spellcheck="false"
                                autocapitalize="characters" placeholder="#B76E79" aria-describedby="${id}-hex-error">
                            <p class="palette-input-error" id="${id}-hex-error" data-hex-error hidden>Enter a six-digit HEX code.</p>
                        </div>` : ''}
                    <div class="palette-custom-main">
                        <p class="palette-custom-help" id="${id}-custom-help">Pick a shade beyond the presets.</p>
                        <label class="palette-custom-button">
                            <span class="palette-custom-icon" aria-hidden="true"></span>
                            <span>Choose custom color</span>
                            <input type="color" data-main-color value="${DEFAULT_COLOR}" aria-describedby="${id}-custom-help">
                        </label>
                    </div>
                </div>
                <div class="palette-wheel-panel">
                    <div class="palette-wheel-guide">
                        <div class="palette-wheel" data-wheel aria-hidden="true">
                            <div class="palette-wheel-center">
                                <span class="palette-center-swatch" data-center-swatch hidden></span>
                            </div>
                            <span class="palette-marker palette-marker-main" data-marker hidden></span>
                            <span class="palette-marker palette-marker-complement" data-marker hidden></span>
                            <span class="palette-marker palette-marker-split" data-marker hidden></span>
                            <span class="palette-marker palette-marker-split" data-marker hidden></span>
                        </div>
                        <div class="palette-wheel-description">
                            <strong>Color wheel</strong>
                            <p class="palette-help">Choose a hue from the ring.</p>
                        </div>
                    </div>
                    <ul class="palette-legend" data-wheel-legend aria-hidden="true" hidden>
                        <li><span></span><span data-legend-label></span></li>
                        <li><span></span><span data-legend-label></span></li>
                        <li><span></span><span data-legend-label></span></li>
                    </ul>
                </div>
            </div>
        </section>
        <section class="palette-main-preview" aria-labelledby="${id}-main-label">
            <span class="palette-main-paint" data-main-paint aria-hidden="true"></span>
            <div class="palette-main-details">
                <h2 id="${id}-main-label">Main color</h2>
                <div aria-live="polite" aria-atomic="true">
                    <strong data-main-name></strong>
                    ${showHex ? '<code class="palette-hex" data-main-code></code>' : ''}
                </div>
            </div>
        </section>
        <section class="palette-accent-section" aria-labelledby="${id}-accents">
            <header class="palette-accent-header">
                <h2 class="palette-section-title" id="${id}-accents" data-accent-heading></h2>
                ${styleSelect ? `
                    <div class="palette-style-control">
                        <label class="palette-label" for="${styleSelect.id}">Palette style</label>
                        <p id="${id}-style-description" class="palette-help" data-style-description aria-live="polite"></p>
                    </div>` : ''}
            </header>
            <p class="palette-help palette-neutral" data-neutral hidden>This shade has too little hue to show distinct accents. You can add a custom accent below.</p>
            <div class="palette-suggestions" data-palette-suggestions hidden>
                <div class="palette-theme-choices" role="group" aria-label="Bouquet themes" data-bouquet-themes hidden>
                    ${[0, 1, 2].map(themeCard).join('')}
                </div>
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
        </section>`;

    const find = selector => container.querySelector(selector);
    const wheel = find('[data-wheel]');
    const wheelHue = find('[data-wheel-hue]');
    const customOption = find('[data-custom-option]');
    const presetChip = find('[data-preset-chip]');
    const wheelLegend = find('[data-wheel-legend]');
    const legendLabels = [...wheelLegend.querySelectorAll('[data-legend-label]')];
    const mainColor = find('[data-main-color]');
    const hexInput = find('[data-main-hex]');
    const hexError = find('[data-hex-error]');
    const centerSwatch = find('[data-center-swatch]');
    const mainPaint = find('[data-main-paint]');
    const mainName = find('[data-main-name]');
    const mainCode = find('[data-main-code]');
    const markers = [...container.querySelectorAll('[data-marker]')];
    const neutral = find('[data-neutral]');
    const accentHeading = find('[data-accent-heading]');
    const styleDescription = find('[data-style-description]');
    const paletteSuggestions = find('[data-palette-suggestions]');
    const paletteRows = [...paletteSuggestions.querySelectorAll('li')];
    const bouquetThemes = find('[data-bouquet-themes]');
    const themeButtons = [...bouquetThemes.querySelectorAll('button')];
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

    if (styleSelect) {
        styleDescription.before(styleSelect);
        styleSelect.setAttribute('aria-describedby', styleDescription.id);
    }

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
        const mode = styleSelect?.value || 'bouquet';
        const { description, heading = 'Suggested accents', legend } = PALETTE_MODES[mode];
        const harmony = getHarmony(main, mode);
        const hasHarmony = mode !== 'bouquet';
        const choices = hasHarmony ? [] : getBouquetPalettes(main);
        const selectedTheme = choices.find(theme => theme.themeId === bouquetThemeId) ?? choices[0];
        if (selectedTheme) bouquetThemeId = selectedTheme.themeId;
        const options = hasHarmony ? harmony?.suggestions ?? [] : selectedTheme?.accents ?? [];
        const points = [{ angle: harmony?.angle, hex: main }, ...(hasHarmony ? options : [])];
        wheel.dataset.harmony = mode;
        wheelLegend.hidden = !legend || options.length === 0;
        for (const [index, label] of legendLabels.entries()) {
            label.textContent = legend?.[index] ?? '';
            label.parentElement.hidden = !label.textContent;
        }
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
        if (styleDescription && styleDescription.textContent !== description) styleDescription.textContent = description;
        accentHeading.textContent = hasHarmony ? heading : 'Suggested bouquet accents';
        neutral.hidden = !hasHarmony || !harmony || options.length > 0;
        const isArtist = mode === 'artist';
        paletteSuggestions.hidden = isArtist || options.length === 0;
        paletteSuggestions.toggleAttribute('data-bouquet', Boolean(selectedTheme));
        artistSuggestions.hidden = !isArtist || options.length === 0;
        bouquetThemes.hidden = !selectedTheme;
        if (selectedTheme) renderThemes(choices);
        renderSuggestions(isArtist ? artistRows : paletteRows, options);
        renderAccents();
        onChange(getColors(), { bouquetThemeId });
    }

    function renderThemes(choices) {
        themeButtons.forEach((button, index) => {
            const theme = choices[index];
            button.hidden = !theme;
            if (!theme) return;
            button.dataset.bouquetTheme = theme.themeId;
            button.setAttribute('aria-pressed', String(theme.themeId === bouquetThemeId));
            button.querySelector('[data-theme-name]').textContent = theme.label;
            button.querySelector('[data-theme-description]').textContent = theme.description;
            button.querySelectorAll('.palette-theme-swatches > span').forEach((chip, accentIndex) => {
                const accent = theme.accents[accentIndex];
                chip.hidden = !accent;
                if (accent) chip.style.backgroundColor = accent.hex;
            });
        });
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
            row.classList.toggle('palette-suggestion-added', added);
            button.textContent = added ? '✓ Added' : '+ Add';
            button.setAttribute('aria-label', added ? `${name} added` : `Add ${name}`);
            button.setAttribute('aria-disabled', String(added || accents.length >= MAX_ACCENTS));
            button.dataset.hex = hex;
        });
    }

    function setMain(value, updateHex = true) {
        main = normalizeHex(value);
        const name = flowerColorName(main);
        if (main) mainColor.value = main;
        const isCustom = Boolean(main && !presets.has(main));
        customOption.hidden = !isCustom;
        customOption.disabled = !isCustom;
        customOption.value = isCustom ? main : 'custom';
        customOption.textContent = isCustom ? name : '';
        customOption.style.setProperty('--palette-option-color', isCustom ? main : '');
        wheelHue.value = main ?? '';
        presetChip.hidden = !main;
        presetChip.style.backgroundColor = main ?? '';
        centerSwatch.hidden = !main;
        centerSwatch.style.backgroundColor = main ?? '';
        mainPaint.style.backgroundColor = main ?? '';
        mainName.textContent = name || 'Choose a shade above';
        if (mainCode) mainCode.textContent = main ?? '';
        status.textContent = '';
        if (hexInput) {
            if (updateHex) hexInput.value = main ?? '';
            const invalidHex = Boolean(hexInput.value.trim() && !main);
            hexInput.setAttribute('aria-invalid', String(invalidHex));
            hexError.hidden = !invalidHex;
        }
        if (main && accents.includes(main)) {
            accents = accents.filter(hex => hex !== main);
            status.textContent = `${name} is now the main color.`;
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
    for (const button of themeButtons) {
        button.addEventListener('click', () => {
            bouquetThemeId = button.dataset.bouquetTheme;
            status.textContent = '';
            render();
        });
    }
    find('[data-add-accent]').addEventListener('click', () => addAccent(accentColor.value));
    updateAccentName();
    setMain(initialMain ?? '');

    return {
        getColors,
        reset() {
            accents = [];
            bouquetThemeId = '';
            customAccent.open = false;
            accentColor.value = CUSTOM_COLOR;
            updateAccentName();
            mainColor.value = DEFAULT_COLOR;
            setMain('');
        },
    };
}
