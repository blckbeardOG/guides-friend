// Simple password screen. It keeps casual visitors out; it is not real security,
// because the site files and repository are public.
// To change the password: put the SHA-256 of the new password below.
// Get it at https://emn178.github.io/online-tools/sha256.html (or ask Claude).
// Changing it logs everyone out, so they have to enter the new one.
const PASSWORD_SHA256 = '8e487d96c0b2219bc416fe548e6f79a9cb1c990ddd6243f6c969e9b726b6e941';

(function () {
  const KEY = 'ff-pass';
  if (localStorage.getItem(KEY) === PASSWORD_SHA256) return;
  const hide = document.createElement('style');
  hide.textContent = 'body>*:not(#gate){display:none!important}';
  document.head.appendChild(hide);
  async function sha(s) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  document.addEventListener('DOMContentLoaded', () => {
    const f = document.createElement('form');
    f.id = 'gate';
    f.style.cssText = 'max-width:320px;margin:18vh auto;padding:24px;font:16px system-ui,sans-serif;display:grid;gap:12px';
    f.innerHTML = '<h1 style="margin:0;font-size:28px">Fishermans Friend</h1>' +
      '<label for="gate-pw">Password</label>' +
      '<input id="gate-pw" type="password" autocomplete="current-password" required style="font-size:16px;padding:10px;border-radius:6px;border:1px solid #888">' +
      '<button type="submit">Enter</button><p id="gate-err" role="alert" style="margin:0;color:#d9482b"></p>';
    document.body.prepend(f);
    f.querySelector('input').focus();
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const h = await sha(f.querySelector('input').value);
      if (h === PASSWORD_SHA256) { localStorage.setItem(KEY, h); f.remove(); hide.remove(); }
      else f.querySelector('#gate-err').textContent = 'Wrong password.';
    });
  });
})();
