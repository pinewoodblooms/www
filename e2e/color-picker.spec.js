import { expect, test } from '@playwright/test';

const ORDER_API = 'https://api.web3forms.com/submit';

test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-06T12:00:00Z'));
    await page.route('**/*', route => {
        if (new URL(route.request().url()).hostname === '127.0.0.1') return route.continue();
        return route.abort();
    });
});

async function fillOrder(page) {
    await page.locator('#name').fill('Preview Customer');
    await page.locator('#email').fill('customer@example.test');
    await page.locator('#phone').fill('555-0100');
    await page.locator('#size').selectOption('Small');
    await page.locator('#quantity').fill('2');
    await expect(page.locator('#orderSummary')).toContainText('$70');
    await page.locator('#fragrance').selectOption('Lavender');
    await page.locator('#fulfillment').selectOption('In-person pickup');
    await page.locator('#preferredDate').fill('2026-12-18');
}

test('the standalone wheel shows named bouquet accents and keeps the artist wheel available', async ({ page }, testInfo) => {
    await page.goto('/color-wheel/');
    await expect(page.getByRole('heading', { name: 'Color Wheel' })).toBeVisible();

    const wheel = page.locator('[data-wheel]');
    const main = page.getByRole('combobox', { name: 'Main flower color' });
    const picker = page.getByLabel('Pick a custom main color');
    await expect(page.getByRole('button', { name: 'Add Blush Pink' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Direct complement' })).toBeHidden();
    await page.getByLabel('Palette suggestions').selectOption('artist');
    const complement = wheel.locator('.palette-marker-complement');
    await expect(wheel.locator('.palette-marker-main')).toHaveCSS('background-color', 'rgb(183, 110, 121)');
    await expect(complement).toHaveCSS('background-color', 'rgb(110, 183, 110)');
    await expect(wheel.locator('.palette-marker-split').first()).toHaveCSS('background-color', 'rgb(147, 183, 110)');
    await expect(wheel.locator('[data-wheel-family]')).toHaveText('Red family');
    await expect(page.getByRole('heading', { name: 'Direct complement' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Split complements' })).toBeVisible();
    if (testInfo.project.name === 'phone') await complement.tap();
    else await complement.click();
    await expect(main).toHaveValue('#B76E79');
    await expect(page.getByRole('list', { name: 'Selected accents' })).toContainText('Muted Green');

    const box = await wheel.boundingBox();
    const orangeSector = { position: { x: box.width * 0.85, y: box.height * 0.3 } };
    if (testInfo.project.name === 'phone') await wheel.tap(orangeSector);
    else await wheel.click(orangeSector);
    await expect(main.locator('option:checked')).toHaveText('Orange');

    await main.focus();
    await main.press('End');
    await expect(main.locator('option:checked')).toHaveText('Red-violet');

    await picker.fill('#ff0000');
    await expect(main.locator('option:checked')).toHaveText('Red');
    await expect(page.getByRole('button', { name: 'Add Green', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Add Yellow-green', exact: true })).toBeVisible();
    await expect(page.locator('[data-marker]:not([hidden])')).toHaveCount(4);

    await picker.fill('#0000ff');
    await expect(main).toHaveValue('#0000FF');
    await expect(page.getByRole('button', { name: 'Add Orange', exact: true })).toBeVisible();

    await picker.fill('#808080');
    await expect(page.getByText(/This shade has too little hue to show distinct accents/)).toBeVisible();
    await expect(page.locator('[data-marker]:not([hidden])')).toHaveCount(0);
    await main.selectOption('');
    await expect(page.locator('[data-use-palette]')).not.toHaveAttribute('href');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
});

test('triadic and tetradic accents appear on the wheel and carry through to the order by name', async ({ page }) => {
    await page.goto('/color-wheel/');
    const style = page.getByLabel('Palette suggestions');
    const picker = page.getByLabel('Pick a custom main color');
    const rows = page.locator('[data-palette-suggestions] li:not([hidden])');
    const markers = page.locator('[data-marker]:not([hidden])');

    await style.selectOption('triadic');
    await picker.fill('#ff0000');
    await expect(page.getByRole('heading', { name: 'Triadic accents' })).toBeVisible();
    await expect(rows.locator('[data-suggestion-label]')).toHaveText(['Yellow', 'Blue']);
    await expect(markers).toHaveCount(3);
    await page.getByRole('button', { name: 'Add Blue', exact: true }).click();

    await style.selectOption('tetradic');
    await picker.fill('#ff8000');
    await expect(page.getByRole('heading', { name: 'Tetradic accents' })).toBeVisible();
    await expect(rows.locator('[data-suggestion-label]')).toHaveText(['Blue', 'Yellow', 'Violet']);
    await expect(markers).toHaveCount(4);
    await expect(page.getByRole('button', { name: 'Blue added' })).toBeDisabled();
    await page.getByRole('button', { name: 'Add Yellow' }).click();
    await page.getByRole('button', { name: 'Add Violet' }).click();
    await page.getByRole('link', { name: 'Use this palette in my order' }).click();

    await expect(page).toHaveURL(/\?color=FF8000&color=0000FF&color=FFFF00&color=9500FF#contact$/);
    await expect(page.getByRole('combobox', { name: 'Main flower color' }).locator('option:checked')).toHaveText('Orange');
    await expect(page.getByRole('list', { name: 'Selected accents' }).locator('.palette-swatch-name')).toHaveText(['Blue', 'Yellow', 'Violet']);
    await expect(page.getByRole('heading', { name: 'Suggested flower accents' })).toBeVisible();
});

test('chosen colors populate the order and survive the existing email request', async ({ page }) => {
    const messages = [];
    await page.route(ORDER_API, async route => {
        const request = route.request();
        const multipart = new Request(ORDER_API, {
            method: 'POST',
            headers: { 'content-type': request.headers()['content-type'] },
            body: request.postDataBuffer(),
        });
        messages.push((await multipart.formData()).get('message').replaceAll('\r\n', '\n'));
        await route.fulfill({ json: { success: true }, headers: { 'access-control-allow-origin': '*' } });
    });

    await page.goto('/color-wheel/');
    const main = page.getByRole('combobox', { name: 'Main flower color' });
    const selected = page.getByRole('list', { name: 'Selected accents' });
    await expect(main.locator('option:checked')).toHaveText('Dusty Rose');
    await page.getByRole('button', { name: 'Add Blush Pink' }).click();
    await expect(main).toHaveValue('#B76E79');
    await page.getByText('Add a custom accent', { exact: true }).click();
    await page.getByLabel('Pick a custom accent color').fill('#112233');
    await page.getByRole('button', { name: 'Add custom accent' }).click();
    await expect(selected).toHaveText(/Blush Pink.*Deep Blue/);
    await page.getByRole('link', { name: 'Use this palette in my order' }).click();

    await expect(page).toHaveURL(/\?color=B76E79&color=E9B5BD&color=112233#contact$/);
    await expect(main).toHaveValue('#B76E79');
    await expect(selected).toHaveText(/Blush Pink.*Deep Blue/);
    expect(await page.locator('[data-color-picker]').innerText()).not.toMatch(/#[0-9a-f]{6}\b/i);
    await fillOrder(page);
    await page.getByRole('button', { name: 'Submit Custom Order Request' }).click();
    await expect(page.getByText(/Your custom order request has been sent/)).toBeVisible();
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain('Main color: Dusty Rose (#B76E79)\nWax Color Studio: https://packerglenn.github.io/candle-color-mixer/#/batch/new?hex=B76E79&fragrance=Lavender');
    expect(messages[0]).toContain('Accent 1: Blush Pink (#E9B5BD)\nWax Color Studio: https://packerglenn.github.io/candle-color-mixer/#/batch/new?hex=E9B5BD&fragrance=Lavender');
    expect(messages[0]).toContain('Accent 2: Deep Blue (#112233)\nWax Color Studio: https://packerglenn.github.io/candle-color-mixer/#/batch/new?hex=112233&fragrance=Lavender');
    expect(messages[0]).not.toContain('Accent 3:');
    expect(messages[0]).toContain('Fragrance: Lavender');
    expect(messages[0]).toContain('Estimated Pre-Tax Total: $70');
    await expect(main).toHaveValue('');
    await expect(page.getByRole('list', { name: 'Selected accents' })).toBeHidden();
});

test('the order requires an exact main color and enforces the accent limit without replacing choices', async ({ page }) => {
    await page.goto('/?color=BAD#order-colors');
    const main = page.getByRole('combobox', { name: 'Main flower color' });
    const picker = page.getByLabel('Pick a custom main color');
    await expect(page.getByRole('navigation').getByRole('link', { name: 'Color Wheel' })).toHaveCount(0);
    await expect(main).toHaveValue('');
    expect(await main.evaluate(input => input.validity.valueMissing)).toBe(true);
    await picker.fill('#ff0000');
    await expect(page.getByRole('button', { name: /Add .*green/i })).toHaveCount(0);
    for (const label of ['Add Blush Pink', 'Add Burgundy', 'Add Ivory']) {
        await page.getByRole('button', { name: label }).click();
    }
    await page.getByText('Add a custom accent', { exact: true }).click();
    await page.getByLabel('Pick a custom accent color').fill('#222222');
    await page.getByRole('button', { name: 'Add custom accent' }).click();
    await expect(page.getByRole('status')).toHaveText('Remove an accent before adding another.');
    await expect(page.getByRole('list', { name: 'Selected accents' }).getByRole('listitem')).toHaveCount(3);

    await page.getByRole('button', { name: 'Remove Burgundy' }).click();
    await page.getByRole('button', { name: 'Add custom accent' }).click();
    await picker.fill('#ffff00');
    await expect(page.getByRole('button', { name: 'Add Plum' })).toBeDisabled();
    await expect(page.getByRole('list', { name: 'Selected accents' })).toHaveText(/Blush Pink.*Ivory.*Charcoal/);
});

test('private preview displays the exact email and opens the local mixer without posting an order', async ({ page }) => {
    let requests = 0;
    await page.route(ORDER_API, route => { requests++; return route.abort(); });
    await page.route('http://127.0.0.1:4175/?color=A42F7D', async route => {
        const response = await route.fetch();
        const html = (await response.text()).replace('id="contactForm"', 'id="contactForm" data-preview-studio="/candle-color-mixer/"');
        await route.fulfill({ response, body: html });
    });
    await page.goto('/?color=A42F7D#contact');
    await fillOrder(page);
    await page.getByRole('button', { name: 'Preview Order Request' }).click();
    await expect(page.getByText('Preview only. No order was sent.')).toBeVisible();
    await expect(page.locator('.order-preview-message')).toContainText('Main color: Magenta (#A42F7D)');
    await expect(page.getByRole('link', { name: 'Mix #A42F7D in Wax Color Studio' })).toHaveAttribute('href', /\/candle-color-mixer\/#\/batch\/new\?hex=A42F7D&fragrance=Lavender$/);
    expect(requests).toBe(0);
});
