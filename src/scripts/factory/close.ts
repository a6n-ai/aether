import { $, type Cond } from './dom';

export function createClose() {
  const need = $<HTMLTextAreaElement>('#need'), sent = $('.sent');
  const describe = (input: HTMLInputElement) => {
    const bad = !input.checkValidity(), id = input.dataset.error!;
    input.setAttribute('aria-invalid', String(bad));
    if (bad) input.setAttribute('aria-describedby', id); else input.removeAttribute('aria-describedby');
    input.classList.toggle('is-invalid', bad);
  };
  const emailEl = $<HTMLInputElement>('#email');
  emailEl.addEventListener('blur', () => describe(emailEl));
  emailEl.addEventListener('input', () => { if (emailEl.getAttribute('aria-invalid') === 'true') describe(emailEl); });

  const run = (_c: Cond) => {
    const formSubmit = (e: Event) => {
      e.preventDefault();
      if (!need.value.trim()) { need.focus(); sent.textContent = 'Add a sentence about what you need first.'; return; }
      if (!emailEl.checkValidity()) { emailEl.classList.add('is-invalid'); describe(emailEl); emailEl.focus(); return; }
      sent.textContent = 'Thanks. This preview does not send anything yet.';
    };
    const form = $('.close .form'); form.addEventListener('submit', formSubmit);
    return () => form.removeEventListener('submit', formSubmit);
  };
  return { run };
}
