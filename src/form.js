import { t, getLang, onLangChange } from './i18n.js';
import { WAITLIST_ENDPOINT } from './config.js';

// Pragmatic email check: something@something.tld, no spaces.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function initWaitlistForm() {
  const form = document.querySelector('[data-waitlist-form]');
  if (!form) return;
  const input = form.querySelector('input[name="email"]');
  const status = form.querySelector('[data-form-status]');
  const submit = form.querySelector('button[type="submit"]');
  const submitLabel = submit.querySelector('.btn__label');
  let lastMessageKey = null;
  let lastState = null;

  const show = (key, state) => {
    lastMessageKey = key;
    lastState = state;
    status.textContent = key ? t(key) : '';
    status.dataset.state = state || '';
    form.dataset.state = state || '';
    input.setAttribute('aria-invalid', state === 'error-field' ? 'true' : 'false');
  };

  // Keep any visible message in the active language.
  onLangChange(() => {
    if (lastMessageKey) status.textContent = t(lastMessageKey);
    if (form.dataset.state === 'loading') submitLabel.textContent = t('form.loading');
  });

  input.addEventListener('input', () => {
    if (lastState === 'error-field') show(null, null);
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (form.dataset.state === 'loading') return;

    const email = input.value.trim();
    if (!email) { show('form.errEmpty', 'error-field'); input.focus(); return; }
    if (!EMAIL_RE.test(email)) { show('form.errInvalid', 'error-field'); input.focus(); return; }

    const data = new FormData(form);
    if (data.get('company')) return; // honeypot filled → silently ignore bots
    const role = data.get('role') === 'vendor' ? 'vendor' : 'foodie';

    if (!WAITLIST_ENDPOINT) {
      // No backend configured: never pretend the sign-up worked.
      console.warn('[Buju Bites] VITE_WAITLIST_ENDPOINT is not set — waitlist submissions are not being stored.');
      show('form.errNotConnected', 'error');
      return;
    }

    show(null, 'loading');
    submit.disabled = true;
    submitLabel.textContent = t('form.loading');

    try {
      const res = await fetch(WAITLIST_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email, role, lang: getLang(), source: 'coming-soon' }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      form.reset();
      show(role === 'vendor' ? 'form.successVendor' : 'form.success', 'success');
    } catch (err) {
      console.error('[Buju Bites] waitlist submission failed', err);
      show('form.errNetwork', 'error');
    } finally {
      submit.disabled = false;
      submitLabel.textContent = t('form.submit');
    }
  });
}

/** Links marked data-role-link="vendor" preselect the vendor option. */
export function initRoleLinks() {
  document.querySelectorAll('[data-role-link]').forEach((link) => {
    link.addEventListener('click', () => {
      const radio = document.querySelector(`input[name="role"][value="${link.dataset.roleLink}"]`);
      if (radio) radio.checked = true;
    });
  });
}
