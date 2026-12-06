import { DEFAULT_COLOR, MAX_ACCENTS, WHEEL_HUES, getHarmony, normalizeHex, readPalette, wheelHueAt } from './color-palette.js';

const CUSTOM_COLOR = '#E6D9C3';

export function mountColorPicker(container, { id, palette = [], onChange = () => {} }) {
    const [initialMain, ...initialAccents] = readPalette(palette);
    let main;
    let accents = initialAccents;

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
            <ul class="palette-legend" aria-hidden="true">
                <li><span></span>Main</li>
                <li><span></span>Complement</li>
                <li><span></span>Split</li>
            </ul>
            <div class="palette-hue-control">
                <label for="${id}-hue">Artist’s wheel presets</label>
                <select id="${id}-hue" data-wheel-hue>
                    <option value="">Choose a hue</option>
                    ${['Primary', 'Secondary', 'Tertiary'].map(group => `
                        <optgroup label="${group} colors">
                            ${WHEEL_HUES.filter(hue => hue.group === group).map(hue => `
                                <option value="${hue.hex}">${hue.label}</option>`).join('')}
                        </optgroup>`).join('')}
                </select>
            </div>
        </div>
        <div class="palette-controls">
            <label class="palette-label" for="${id}-hex">Main color <span class="palette-required" aria-hidden="true">*</span></label>
            <div class="palette-color-inputs">
                <input type="color" data-main-color value="${DEFAULT_COLOR}" aria-label="Pick a main color">
                <input type="text" id="${id}-hex" data-main-hex placeholder="${DEFAULT_COLOR}" required
                    autocomplete="off" spellcheck="false" autocapitalize="characters" aria-describedby="${id}-help">
            </div>
            <p class="palette-help" id="${id}-help">Use the picker or enter a six-digit HEX code.</p>
            <p class="palette-help palette-neutral" data-neutral hidden>This shade has too little hue to show distinct complements. You can add a custom accent below.</p>
            <div class="palette-suggestions" data-suggestions hidden>
                ${[['Direct complement', 1], ['Split complements', 2]].map(([heading, count]) => `
                    <h3>${heading}</h3>
                    <ul>${`
                        <li>
                            <span class="palette-chip" aria-hidden="true"></span>
                            <div><span data-suggestion-label></span><code></code></div>
                            <button type="button" class="palette-small-button">Add</button>
                        </li>`.repeat(count)}
                    </ul>`).join('')}
            </div>
            <div class="palette-accents">
                <div class="palette-accents-heading">
                    <h3>Selected accents</h3>
                    <span class="palette-help" data-accent-count></span>
                </div>
                <ul class="palette-picked" data-picked aria-label="Selected accents" hidden></ul>
                <details data-custom-accent>
                    <summary>Add a custom accent</summary>
                    <label class="palette-label" for="${id}-accent">Accent HEX</label>
                    <div class="palette-color-inputs">
                        <input type="color" data-accent-color value="${CUSTOM_COLOR}" aria-label="Pick a custom accent color">
                        <input type="text" id="${id}-accent" data-accent-hex value="${CUSTOM_COLOR}"
                            autocomplete="off" spellcheck="false" autocapitalize="characters">
                        <button type="button" class="palette-small-button" data-add-accent aria-label="Add custom accent">Add</button>
                    </div>
                </details>
                <p class="palette-help palette-status" role="status" data-palette-status></p>
            </div>
        </div>`;

    const find = selector => container.querySelector(selector);
    const wheel = find('[data-wheel]');
    const wheelHue = find('[data-wheel-hue]');
    const mainHex = find('[data-main-hex]');
    const mainColor = find('[data-main-color]');
    const centerSwatch = find('[data-center-swatch]');
    const wheelColor = find('[data-wheel-color]');
    const wheelFamily = find('[data-wheel-family]');
    const markers = [...container.querySelectorAll('[data-marker]')];
    const neutral = find('[data-neutral]');
    const suggestions = find('[data-suggestions]');
    const suggestionRows = [...suggestions.querySelectorAll('li')];
    const picked = find('[data-picked]');
    const accentCount = find('[data-accent-count]');
    const customAccent = find('[data-custom-accent]');
    const accentHex = find('[data-accent-hex]');
    const accentColor = find('[data-accent-color]');
    const status = find('[data-palette-status]');
    const getColors = () => main ? [main, ...accents] : [];

    const sectorSize = 360 / WHEEL_HUES.length;
    const stops = WHEEL_HUES.map(({ hex }, index) => `${hex} ${index * sectorSize}deg ${(index + 1) * sectorSize}deg`);
    wheel.style.backgroundImage = `conic-gradient(from ${-sectorSize / 2}deg, ${stops.join(', ')})`;

    function renderAccents() {
        picked.replaceChildren();
        for (const hex of accents) {
            const item = document.createElement('li');
            const swatch = document.createElement('span');
            const code = document.createElement('code');
            const remove = document.createElement('button');
            swatch.className = 'palette-chip';
            swatch.style.backgroundColor = hex;
            swatch.setAttribute('aria-hidden', 'true');
            code.textContent = hex;
            remove.type = 'button';
            remove.textContent = '×';
            remove.setAttribute('aria-label', `Remove accent ${hex}`);
            remove.addEventListener('click', () => {
                const index = accents.indexOf(hex);
                accents.splice(index, 1);
                render();
                (picked.querySelectorAll('button')[Math.min(index, accents.length - 1)] ?? customAccent.querySelector('summary')).focus();
                status.textContent = `Removed ${hex}.`;
            });
            item.append(swatch, code, remove);
            picked.append(item);
        }
        picked.hidden = accents.length === 0;
        accentCount.textContent = `${accents.length} of ${MAX_ACCENTS}`;
    }

    function render() {
        const harmony = getHarmony(main);
        const accentSuggestions = harmony?.suggestions ?? [];
        const points = [{ angle: harmony?.angle, label: 'Main color', hex: main }, ...accentSuggestions];
        centerSwatch.hidden = !main;
        centerSwatch.style.backgroundColor = main ?? '';
        wheelColor.textContent = main ?? 'Pick a color';
        wheelFamily.hidden = !harmony?.family;
        wheelFamily.textContent = harmony?.family ? `${harmony.family} family` : '';
        for (const [index, marker] of markers.entries()) {
            const point = points[index];
            marker.hidden = point?.angle == null;
            if (marker.hidden) continue;
            const radians = point.angle * Math.PI / 180;
            marker.style.left = `${50 + Math.sin(radians) * 40}%`;
            marker.style.top = `${50 - Math.cos(radians) * 40}%`;
            marker.style.backgroundColor = point.hex;
            marker.dataset.hex = point.hex;
            marker.title = index === 0 ? `${point.label} ${point.hex}` : `Add ${point.family} ${point.hex} as an accent`;
        }
        neutral.hidden = !harmony || accentSuggestions.length > 0;
        suggestions.hidden = accentSuggestions.length === 0;
        accentSuggestions.forEach(({ label, family, hex }, index) => {
            const row = suggestionRows[index];
            const button = row.querySelector('button');
            const added = accents.includes(hex);
            row.querySelector('.palette-chip').style.backgroundColor = hex;
            row.querySelector('[data-suggestion-label]').textContent = family;
            row.querySelector('code').textContent = hex;
            button.textContent = added ? 'Added' : 'Add';
            button.setAttribute('aria-label', added ? `${label}: ${family} ${hex} added` : `Add ${label}: ${family} ${hex}`);
            button.setAttribute('aria-disabled', String(added || hex === main || accents.length >= MAX_ACCENTS));
            button.dataset.hex = hex;
        });
        renderAccents();
        onChange(getColors());
    }

    function setMain(value, writeInput = true) {
        main = normalizeHex(value);
        if (writeInput) mainHex.value = main ?? value;
        mainHex.setCustomValidity(value && !main ? 'Enter a six-digit HEX code such as #B76E79.' : '');
        if (main) mainColor.value = main;
        wheelHue.value = WHEEL_HUES.some(hue => hue.hex === main) ? main : '';
        status.textContent = '';
        if (main && accents.includes(main)) {
            accents = accents.filter(hex => hex !== main);
            status.textContent = `${main} is now the main color.`;
        }
        render();
    }

    function addAccent(value) {
        const hex = normalizeHex(value);
        if (!hex) {
            accentHex.setAttribute('aria-invalid', 'true');
            status.textContent = 'Enter a six-digit accent HEX code.';
            accentHex.focus();
        } else if (!main) {
            status.textContent = 'Choose a main color first.';
            mainHex.focus();
        } else if (hex === main || accents.includes(hex)) {
            status.textContent = `${hex} is already in your palette.`;
        } else if (accents.length >= MAX_ACCENTS) {
            status.textContent = 'Remove an accent before adding another.';
        } else {
            accents.push(hex);
            render();
            status.textContent = `Added ${hex} as accent ${accents.length}.`;
        }
    }

    mainHex.addEventListener('input', () => setMain(mainHex.value, false));
    mainHex.addEventListener('change', () => {
        if (main !== normalizeHex(mainHex.value)) setMain(mainHex.value);
        else if (main) mainHex.value = main;
    });
    mainColor.addEventListener('input', () => setMain(mainColor.value));
    mainColor.addEventListener('change', () => setMain(mainColor.value));
    wheelHue.addEventListener('change', () => { if (wheelHue.value) setMain(wheelHue.value); });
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
    suggestionRows.forEach(row => {
        const button = row.querySelector('button');
        button.addEventListener('click', () => {
            if (button.getAttribute('aria-disabled') !== 'true') addAccent(button.dataset.hex);
        });
    });
    for (const event of ['input', 'change']) {
        accentColor.addEventListener(event, () => {
            accentHex.value = accentColor.value.toUpperCase();
            accentHex.removeAttribute('aria-invalid');
        });
    }
    accentHex.addEventListener('input', () => accentHex.removeAttribute('aria-invalid'));
    accentHex.addEventListener('keydown', event => {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        addAccent(accentHex.value);
    });
    find('[data-add-accent]').addEventListener('click', () => addAccent(accentHex.value));
    setMain(initialMain ?? '');

    return {
        getColors,
        reset() {
            accents = [];
            customAccent.open = false;
            accentHex.removeAttribute('aria-invalid');
            accentColor.value = CUSTOM_COLOR;
            accentHex.value = CUSTOM_COLOR;
            mainColor.value = DEFAULT_COLOR;
            setMain('');
        },
    };
}
