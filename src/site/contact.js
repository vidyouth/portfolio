// The contact form: loads Cloudflare Turnstile only when the form is about to
// be used, then posts to /api/contact and shows what the server says.
const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
// Turnstile's public always-pass key, which matches the test secret in .dev.vars.example.
const TEST_KEY = '1x00000000000000000000AA';

let script;
const loadTurnstile = () =>
  (script ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => resolve(window.turnstile);
    s.onerror = () => {
      script = undefined;
      s.remove();
      reject(new Error('Turnstile did not load'));
    };
    document.head.append(s);
  }));

export function mountContact(form) {
  const status = form.querySelector('#sent');
  const button = form.querySelector('button');
  const box = form.querySelector('#check');
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  let widget;
  let token = '';

  const say = (text, kind = '') => {
    status.textContent = text;
    status.className = kind;
  };
  const showErrors = (fields = {}) => {
    for (const name of ['name', 'email', 'message']) {
      form.elements[name].setAttribute('aria-invalid', String(!!fields[name]));
      form.querySelector(`#e-${name}`).textContent = fields[name] ?? '';
    }
  };

  const start = async () => {
    if (widget !== undefined) return;
    widget = null;
    try {
      const turnstile = await loadTurnstile();
      widget = turnstile.render(box, {
        sitekey: local ? TEST_KEY : form.dataset.sitekey,
        theme: 'dark',
        callback: (t) => (token = t),
        'expired-callback': () => (token = ''),
        'error-callback': () => {
          token = '';
          say('The spam check could not run. Please reload the page or try another browser.', 'bad');
          return true;
        },
      });
    } catch {
      widget = undefined; // try again on the next focus or submit
      say('The spam check could not load. An ad blocker may be stopping it.', 'bad');
    }
  };
  form.addEventListener('focusin', start);

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    showErrors();
    if (!token) {
      say('Checking that you are a person. Press Send again in a moment.');
      return start();
    }
    const value = (name) => form.elements[name].value;
    button.disabled = true;
    say('Sending your message.');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: value('name'),
          email: value('email'),
          message: value('message'),
          website: value('website'),
          turnstileToken: token,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        form.reset();
        say('Thank you, your message was sent. A confirmation is on its way to your email.', 'good');
      } else {
        showErrors(body.fields);
        say(body.error ?? 'Something went wrong. Please try again.', 'bad');
        form.querySelector('[aria-invalid=true]')?.focus();
      }
    } catch {
      say('Your message was not sent. Please check your connection and try again.', 'bad');
    }
    // A token works once, so ask for a fresh one either way.
    token = '';
    window.turnstile?.reset(widget);
    button.disabled = false;
  });
}
