import { DEFAULT_COLOR, createOrderLink } from './color-palette.js';
import { mountColorPicker } from './color-picker.js';

const orderPage = new URL('../', location.href);
const orderLink = document.querySelector('[data-use-palette]');

mountColorPicker(document.querySelector('[data-color-picker]'), {
    id: 'wheel',
    palette: [DEFAULT_COLOR],
    styleSelect: document.querySelector('#palette-style'),
    onChange(colors) {
        if (colors.length > 0) {
            orderLink.href = createOrderLink(orderPage, colors).href;
            orderLink.removeAttribute('aria-disabled');
        } else {
            orderLink.removeAttribute('href');
            orderLink.setAttribute('aria-disabled', 'true');
        }
    },
});
