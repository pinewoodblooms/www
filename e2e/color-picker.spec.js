import { expect, test } from '@playwright/test';

const ORDER_API = 'https://api.web3forms.com/submit';
const STUDIO_URL = 'https://victorious-cliff-01ec5cd0f.8.azurestaticapps.net/';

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

test('the former standalone wheel redirects to Wax Color Studio', async ({ page }) => {
    await page.route('https://packerglenn.github.io/candle-color-mixer/', route =>
        route.fulfill({ contentType: 'text/html', body: '<title>Wax Color Studio</title>' })
    );
    await page.goto('/color-wheel/');
    await expect(page).toHaveURL('https://packerglenn.github.io/candle-color-mixer/#/color-wheel');
    await expect(page).toHaveTitle('Wax Color Studio');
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

    await page.goto('/?color=B76E79&color=E9B5BD#contact');
    const main = page.getByRole('combobox', { name: 'Flower color presets' });
    const selected = page.getByRole('list', { name: 'Selected accents' });
    await expect(main.locator('option:checked')).toHaveText('Dusty Rose');
    await expect(selected).toContainText('Blush Pink');
    await expect(main).toHaveValue('#B76E79');
    const themes = page.getByRole('group', { name: 'Bouquet themes' });
    await expect(themes.getByRole('button', { name: 'Soft & tonal', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Add Mauve', exact: true }).click();
    const richTheme = themes.getByRole('button', { name: 'Rich & moody', exact: true });
    await richTheme.click();
    await expect(richTheme).toHaveAttribute('aria-pressed', 'true');
    await expect(richTheme).toHaveAccessibleDescription('Deeper accents bring out the main color.');
    await expect(page.getByRole('button', { name: 'Add Plum', exact: true })).toBeVisible();
    await expect(selected).toHaveText(/Blush Pink.*Mauve/);
    await page.getByText('Add a custom accent', { exact: true }).click();
    await page.getByLabel('Pick a custom accent color').fill('#112233');
    await page.getByRole('button', { name: 'Add custom accent' }).click();
    await expect(main).toHaveValue('#B76E79');
    await expect(selected).toHaveText(/Blush Pink.*Mauve.*Deep Blue/);
    expect(await page.locator('[data-color-picker]').innerText()).not.toMatch(/#[0-9a-f]{6}\b/i);
    await fillOrder(page);
    await page.getByRole('button', { name: 'Submit Custom Order Request' }).click();
    await expect(page.getByText(/Your custom order request has been sent/)).toBeVisible();
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain(`Main color: Dusty Rose (#B76E79)\nWax Color Studio: ${STUDIO_URL}#/batch/new?hex=B76E79&fragrance=Lavender`);
    expect(messages[0]).toContain(`Accent 1: Blush Pink (#E9B5BD)\nWax Color Studio: ${STUDIO_URL}#/batch/new?hex=E9B5BD&fragrance=Lavender`);
    expect(messages[0]).toContain(`Accent 2: Mauve (#AC819B)\nWax Color Studio: ${STUDIO_URL}#/batch/new?hex=AC819B&fragrance=Lavender`);
    expect(messages[0]).toContain(`Accent 3: Deep Blue (#112233)\nWax Color Studio: ${STUDIO_URL}#/batch/new?hex=112233&fragrance=Lavender`);
    expect(messages[0]).toContain('Fragrance: Lavender');
    expect(messages[0]).toContain('Estimated Pre-Tax Total: $70');
    await expect(main).toHaveValue('');
    await expect(page.getByRole('list', { name: 'Selected accents' })).toBeHidden();
});

test('the order requires an exact main color and enforces the accent limit without replacing choices', async ({ page }) => {
    await page.goto('/?color=BAD#order-colors');
    const main = page.getByRole('combobox', { name: 'Flower color presets' });
    const picker = page.getByLabel('Choose custom color');
    await expect(page.getByRole('navigation').getByRole('link', { name: 'Color Wheel' })).toHaveCount(0);
    await expect(main).toHaveValue('');
    expect(await main.evaluate(input => input.validity.valueMissing)).toBe(true);
    await picker.fill('#ff0000');
    await expect(page.getByRole('button', { name: /Add .*green/i })).toHaveCount(0);
    await page.getByRole('button', { name: 'Add Blush Pink' }).click();
    await page.getByRole('button', { name: 'Rich & moody', exact: true }).click();
    for (const label of ['Add Burgundy', 'Add Ivory']) {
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
    await page.getByRole('button', { name: 'Fresh contrast', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Add Plum' })).toBeDisabled();
    await expect(page.getByRole('list', { name: 'Selected accents' })).toHaveText(/Blush Pink.*Ivory.*Charcoal/);
});

test('the order selects a main color before offering bouquet accents', async ({ page }) => {
    await page.goto('/#order-colors');
    const colors = page.locator('[data-color-picker]');
    const presets = page.getByRole('combobox', { name: 'Flower color presets' });
    await expect(page.getByLabel('Palette style')).toHaveCount(0);
    await expect(colors.locator('[data-main-name]')).toHaveText('Choose a shade above');
    await expect(colors.locator('[data-palette-suggestions]')).toBeHidden();

    await presets.selectOption('#F0AC91');
    await expect(colors.locator('[data-main-name]')).toHaveText('Peach');
    await expect(colors.locator('[data-preset-chip]')).toHaveCSS('background-color', 'rgb(240, 172, 145)');
    await expect(colors.getByRole('heading', { name: 'Suggested bouquet accents' })).toBeVisible();
    await expect(colors.getByRole('button', { name: 'Add Shell Pink' })).toBeVisible();
    await expect(colors.getByRole('group', { name: 'Bouquet themes' }).getByRole('button')).toHaveCount(3);

    const wheel = colors.locator('[data-wheel]');
    const size = await wheel.boundingBox();
    // At the bottom of the 12-hue ring, green is the main hue.
    await wheel.click({ position: { x: size.width / 2, y: size.height * 0.9 } });
    await expect(colors.locator('[data-main-name]')).toHaveText('Green');
    await expect(colors.getByRole('button', { name: 'Add Ivory' })).toBeVisible();

    const layout = await colors.evaluate(picker => {
        const bounds = selector => picker.querySelector(selector).getBoundingClientRect();
        const main = bounds('.palette-main-preview');
        const custom = bounds('.palette-custom-button');
        const accents = bounds('[data-palette-suggestions]');
        return custom.height >= 44 && custom.bottom < main.top && main.bottom < accents.top;
    });
    expect(layout).toBe(true);
    expect(await colors.innerText()).not.toMatch(/#[0-9a-f]{6}\b/i);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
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
