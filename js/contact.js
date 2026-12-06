import { formatOrderColors, studioLinkFor } from './color-palette.js';
import { mountColorPicker } from './color-picker.js';

document.addEventListener('DOMContentLoaded', async function() {
    const contactForm = document.getElementById('contactForm');
    if (!contactForm) return;

    const palette = mountColorPicker(contactForm.querySelector('[data-color-picker]'), {
        id: 'order',
        palette: new URLSearchParams(location.search).getAll('color'),
    });
    const submitButton = contactForm.querySelector('button[type="submit"]');
    const previewStudio = contactForm.dataset.previewStudio;
    const studioPage = previewStudio ? new URL(previewStudio, location.href) : undefined;
    if (previewStudio) submitButton.textContent = 'Preview Order Request';

    const sizeSelect = document.getElementById('size');
    const quantityInput = document.getElementById('quantity');
    const preferredDateInput = document.getElementById('preferredDate');
    const availabilityHelp = document.getElementById('availabilityHelp');
    const preferredDateFeedback = document.getElementById('preferredDateFeedback');
    const orderSummary = document.getElementById('orderSummary');
    const blockedDates = await loadBlockedDates();
    const rollingPreparationDates = getRollingPreparationDates(3);
    const disabledDates = new Set([...blockedDates, ...rollingPreparationDates]);
    const datePicker = initializeDatePicker(preferredDateInput, disabledDates);

    function getSelectedSize() {
        const option = sizeSelect.selectedOptions[0];
        if (!option || !option.value) return null;

        return {
            name: option.value,
            price: Number(option.dataset.price || 0),
            minDays: Number(option.dataset.minDays || 0),
            maxDays: Number(option.dataset.maxDays || 0),
            label: option.textContent.trim()
        };
    }

    function updateOrderDetails() {
        const size = getSelectedSize();
        const quantity = Math.max(1, Number(quantityInput.value || 1));
        const timingAdjustment = getQuantityTimingAdjustment(quantity);

        if (!size) {
            preferredDateInput.removeAttribute('min');
            preferredDateInput.value = '';
            preferredDateInput.setCustomValidity('');
            if (datePicker) {
                datePicker.clear();
                datePicker.set('minDate', null);
            }
            availabilityHelp.textContent = 'Select a size to see the earliest available date.';
            orderSummary.textContent = 'Select a size and quantity to see pricing and timing.';
            return;
        }

        const adjustedMinDays = size.minDays + timingAdjustment.extraDays;
        const adjustedMaxDays = size.maxDays + timingAdjustment.extraDays;
        const earliestDate = addAvailableDays(new Date(), adjustedMinDays, blockedDates);
        const latestTypicalDate = addAvailableDays(new Date(), adjustedMaxDays, blockedDates);
        const earliestDateValue = formatDateValue(earliestDate);
        const total = size.price * quantity;

        preferredDateInput.min = earliestDateValue;
        if (datePicker) {
            datePicker.set('minDate', earliestDateValue);
            const selectedDate = preferredDateInput.value ? parseDateValue(preferredDateInput.value) : null;
            if (selectedDate && selectedDate < earliestDate) {
                datePicker.clear();
            }
        }
        availabilityHelp.textContent = `${size.name} vases need ${adjustedMinDays}-${adjustedMaxDays} available days for this quantity. Earliest available date: ${formatDisplayDate(earliestDate)}.${timingAdjustment.helpText ? ` ${timingAdjustment.helpText}` : ''}`;
        orderSummary.innerHTML = `
            <strong>${escapeHtml(size.name)}:</strong> $${size.price} each + applicable NY sales tax<br>
            <strong>Estimated pre-tax total:</strong> $${total}<br>
            <strong>Sales tax:</strong> Added when your order is confirmed<br>
            <strong>Typical timing:</strong> ${formatDisplayDate(earliestDate)} to ${formatDisplayDate(latestTypicalDate)}
            ${timingAdjustment.summaryText ? `<br><strong>Quantity note:</strong> ${escapeHtml(timingAdjustment.summaryText)}` : ''}
        `;

        validatePreferredDate();
    }

    function validatePreferredDate() {
        const size = getSelectedSize();
        const quantity = Math.max(1, Number(quantityInput.value || 1));
        const timingAdjustment = getQuantityTimingAdjustment(quantity);
        const selectedValue = preferredDateInput.value;
        preferredDateInput.setCustomValidity('');

        if (!size || !selectedValue) return;

        const earliestDate = addAvailableDays(new Date(), size.minDays + timingAdjustment.extraDays, blockedDates);
        const selectedDate = parseDateValue(selectedValue);

        if (selectedDate < earliestDate) {
            preferredDateInput.setCustomValidity('Please select a later date.');
            preferredDateFeedback.textContent = `Please select ${formatDisplayDate(earliestDate)} or later.`;
            return;
        }

        if (blockedDates.has(selectedValue)) {
            preferredDateInput.setCustomValidity('Please select a date that is not blocked out.');
            preferredDateFeedback.textContent = 'That date is currently blocked out. Please choose another date.';
            return;
        }

        if (rollingPreparationDates.has(selectedValue)) {
            preferredDateInput.setCustomValidity('Please select a date outside the preparation window.');
            preferredDateFeedback.textContent = 'The current day and next preparation days are unavailable. Please choose a later date.';
            return;
        }

        preferredDateFeedback.textContent = 'Please select an available date.';
    }

    sizeSelect.addEventListener('change', updateOrderDetails);
    quantityInput.addEventListener('input', updateOrderDetails);
    preferredDateInput.addEventListener('input', validatePreferredDate);
    updateOrderDetails();

    contactForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        if (submitButton.disabled) return;
        validatePreferredDate();

        if (!contactForm.checkValidity()) {
            e.stopPropagation();
            contactForm.classList.add('was-validated');
            return;
        }

        const formData = new FormData(contactForm);
        const size = getSelectedSize();
        const quantity = Math.max(1, Number(formData.get('quantity') || 1));
        const timingAdjustment = getQuantityTimingAdjustment(quantity);
        const estimatedTotal = size.price * quantity;

        let messageBody = `Name: ${formData.get('name')}\n`;
        messageBody += `Email: ${formData.get('email')}\n`;
        messageBody += `Phone: ${formData.get('phone')}\n\n`;
        messageBody += `--- CUSTOM ORDER REQUEST ---\n`;
        messageBody += `Size: ${size.label}\n`;
        messageBody += `Quantity: ${quantity}\n`;
        messageBody += `Estimated Pre-Tax Total: $${estimatedTotal}\n`;
        messageBody += `Sales Tax: Applicable NY sales tax to be added when order is confirmed\n`;
        if (timingAdjustment.summaryText) {
            messageBody += `Quantity Timing Note: ${timingAdjustment.summaryText}\n`;
        }
        const colors = palette.getColors();
        const fragrance = formData.get('fragrance');
        messageBody += formatOrderColors(colors, studioPage, fragrance);
        messageBody += `Fragrance: ${fragrance}\n`;
        messageBody += `Pickup/Delivery: ${formData.get('fulfillment')}\n`;
        messageBody += `Preferred Date: ${formatDisplayDate(parseDateValue(formData.get('preferredDate')))}\n\n`;
        messageBody += `Special Notes:\n${formData.get('specialNotes') || 'N/A'}\n`;

        const formMessage = document.getElementById('formMessage');
        if (previewStudio) {
            showOrderPreview(formMessage, messageBody, colors, studioPage, fragrance);
            return;
        }
        const accessKey = 'c188c090-7385-41f7-84b5-3fd56025de30';
        const subject = 'Pinewood Blooms Custom Order Request';

        if (accessKey === 'YOUR_WEB3FORM_ACCESS_KEY') {
            const encodedSubject = encodeURIComponent(subject);
            const encodedBody = encodeURIComponent(messageBody);
            formMessage.innerHTML = `<div class="alert alert-info" role="alert">Online sending is not connected yet. Please email us directly at <a href="mailto:pinewoodblooms@gmail.com?subject=${encodedSubject}&body=${encodedBody}">pinewoodblooms@gmail.com</a>.</div>`;
            return;
        }

        const web3FormData = new FormData();
        web3FormData.append('access_key', accessKey);
        web3FormData.append('name', formData.get('name'));
        web3FormData.append('email', formData.get('email'));
        web3FormData.append('subject', subject);
        web3FormData.append('message', messageBody);
        web3FormData.append('from_name', 'Pinewood Blooms Website');

        submitButton.disabled = true;
        try {
            const response = await fetch('https://api.web3forms.com/submit', {
                method: 'POST',
                body: web3FormData
            });

            const result = await response.json();
            if (result.success) {
                formMessage.innerHTML = '<div class="alert alert-success" role="alert">Thank you. Your custom order request has been sent, and we will follow up to confirm details.</div>';
                contactForm.reset();
                palette.reset();
                contactForm.classList.remove('was-validated');
                updateOrderDetails();
            } else {
                formMessage.innerHTML = '<div class="alert alert-danger" role="alert">There was an error sending your request. Please try again.</div>';
            }
        } catch (error) {
            console.error('Form submission error:', error);
            formMessage.innerHTML = '<div class="alert alert-danger" role="alert">There was an error sending your request. Please try again.</div>';
        } finally {
            submitButton.disabled = false;
        }
    });
    submitButton.disabled = false;
});

function showOrderPreview(container, message, colors, studioPage, fragrance) {
    const heading = document.createElement('p');
    heading.setAttribute('role', 'status');
    heading.textContent = 'Preview only. No order was sent.';
    const links = document.createElement('ul');
    links.className = 'order-preview-links';
    for (const hex of colors) {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = studioLinkFor(hex, studioPage, fragrance).href;
        link.textContent = `Mix ${hex} in Wax Color Studio`;
        link.target = '_blank';
        link.rel = 'noopener';
        item.append(link);
        links.append(item);
    }
    const body = document.createElement('pre');
    body.className = 'order-preview-message';
    body.textContent = message;
    container.replaceChildren(heading, links, body);
}

async function loadBlockedDates() {
    try {
        const response = await fetch('data/block-out-days.csv');
        if (!response.ok) throw new Error(`Block-out request failed: ${response.status}`);

        const csvData = await response.text();
        return new Set(csvData
            .split(/\r?\n/)
            .slice(1)
            .map(line => line.split(',')[0].trim())
            .filter(date => /^\d{4}-\d{2}-\d{2}$/.test(date)));
    } catch (error) {
        console.error('Error loading block-out days:', error);
        return new Set();
    }
}

function initializeDatePicker(input, blockedDates) {
    if (!window.flatpickr) return null;

    return flatpickr(input, {
        dateFormat: 'Y-m-d',
        disableMobile: true,
        disable: [...blockedDates],
        onChange: () => {
            input.dispatchEvent(new Event('input', { bubbles: true }));
        }
    });
}

function getRollingPreparationDates(days) {
    const dates = new Set();
    const date = new Date();
    date.setHours(0, 0, 0, 0);

    for (let i = 0; i < days; i++) {
        const blockedDate = new Date(date);
        blockedDate.setDate(date.getDate() + i);
        dates.add(formatDateValue(blockedDate));
    }

    return dates;
}

function getQuantityTimingAdjustment(quantity) {
    if (quantity > 10) {
        return {
            extraDays: 3,
            helpText: 'Orders over 10 require date confirmation, and Pinewood Blooms will reach out to confirm timing.',
            summaryText: 'Orders over 10 may impact the requested pickup or local delivery date. Pinewood Blooms will reach out to confirm the order date.'
        };
    }

    if (quantity >= 5) {
        return {
            extraDays: 3,
            helpText: 'Quantities of 5 or more add 3 available days and may affect the requested date.',
            summaryText: 'Quantities of 5 or more add 3 available days to the standard timeframe. Pinewood Blooms will reach out if the requested date needs adjustment.'
        };
    }

    return {
        extraDays: 0,
        helpText: '',
        summaryText: ''
    };
}

function addAvailableDays(startDate, days, blockedDates) {
    const date = new Date(startDate);
    date.setHours(0, 0, 0, 0);

    let addedDays = 0;
    while (addedDays < days) {
        date.setDate(date.getDate() + 1);
        if (!blockedDates.has(formatDateValue(date))) {
            addedDays++;
        }
    }

    return date;
}

function parseDateValue(value) {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day);
}

function formatDateValue(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function formatDisplayDate(date) {
    return date.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric'
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
