'use strict';
// A publisher receives a review link. Only the URL fragment contains the
// per-build key. No login, payment, telemetry or other application service.
(async function preview() {
  if (location.hash.length < 2) return;
  const heading = document.getElementById('title');
  const message = document.getElementById('message');
  const pin = 'c6cc7c59d461ca4f64f283942b09932dd19a2352cdd4dba48cf001f17d79396c';
  const status = (a, b) => { heading.textContent = a; message.textContent = b; };
  const support = () => status('Check the link', 'Please open the complete preview URL in a recent browser. If it still fails, ask the sender for a fresh link.');
  const token = location.hash.slice(1);
  if (!/^[a-zA-Z0-9_-]{43}$/.test(token)) return support();
  try {
    status('Opening the chart…', 'Loading the playable edition.');
    const bytes = Uint8Array.from(atob(token.replaceAll('-', '+').replaceAll('_', '/') + '='), x => x.charCodeAt(0));
    const key = await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['decrypt']);
    const response = await fetch('./edition.bin', {credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer'});
    if (!response.ok) throw Error('Missing edition');
    const edition = new Uint8Array(await response.arrayBuffer());
    const data = await crypto.subtle.decrypt({name: 'AES-GCM', iv: edition.slice(0, 12)}, key, edition.slice(12));
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
    if (Array.from(digest, b => b.toString(16).padStart(2, '0')).join('') !== pin) throw Error('Wrong edition');
    const game = new TextDecoder('utf-8', {fatal: true}).decode(data);
    const isolated = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; connect-src \'none\'; font-src data:; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; img-src data:; form-action \'none\'; base-uri \'none\'">';
    const frame = document.createElement('iframe');
    frame.title = 'Ternpost';
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.referrerPolicy = 'no-referrer';
    frame.srcdoc = game.replace('<head>', '<head>' + isolated);
    document.title = 'Ternpost · The island mail run';
    document.body.replaceChildren(frame);
  } catch {
    support();
  }
})();
