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
    const formSubmit = async (e: Event) => {
      e.preventDefault();
      if (!need.value.trim()) { need.focus(); sent.textContent = 'Add a sentence about what you need first.'; return; }
      if (!emailEl.checkValidity()) { emailEl.classList.add('is-invalid'); describe(emailEl); emailEl.focus(); return; }
      const form = e.currentTarget as HTMLFormElement, button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
      button.disabled = true; sent.textContent = 'Sending...';
      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(Object.fromEntries(new FormData(form))),
        });
        if (!res.ok) throw new Error(String(res.status));
        form.reset();
        sent.textContent = 'Thanks. We have your message and will reply by email with a plan.';
      } catch {
        sent.textContent = 'That did not send. Please email hi@a6n.ai and we will pick it up from there.';
      } finally {
        button.disabled = false;
        (window as unknown as { turnstile?: { reset(): void } }).turnstile?.reset();
      }
    };
    const form = $('.close .form'); form.addEventListener('submit', formSubmit);
    return () => form.removeEventListener('submit', formSubmit);
  };
  return { run };
}
