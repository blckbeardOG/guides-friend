// Simple password screen. It keeps casual visitors out; it is not real security,
// because the site files and repository are public.
// To change the password: put the SHA-256 of the new password (in lowercase) below.
// Get it at https://emn178.github.io/online-tools/sha256.html (or ask Claude).
// Changing it logs everyone out, so they have to enter the new one.
const PASSWORD_SHA256 = '8e487d96c0b2219bc416fe548e6f79a9cb1c990ddd6243f6c969e9b726b6e941';

(function () {
  // Tells the page a password screen is on, so shared links can say so.
  window.FF_PASSWORD = true;
  const KEY = 'ff-pass';
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  if (saved === PASSWORD_SHA256) return;
  const hide = document.createElement('style');
  hide.textContent = 'body>*:not(#gate){display:none!important}';
  document.head.appendChild(hide);
  // Pure JS SHA-256 so it also works on plain http://, where crypto.subtle is missing.
  function sha(str) {
    const K = [], H = [];
    let n = 2;
    for (let c = 0; c < 64; n++) {
      let p = true;
      for (let d = 2; d * d <= n; d++) if (n % d === 0) { p = false; break; }
      if (!p) continue;
      if (c < 8) H[c] = (Math.pow(n, 1 / 2) * 4294967296) | 0;
      K[c++] = (Math.pow(n, 1 / 3) * 4294967296) | 0;
    }
    const b = [...new TextEncoder().encode(str)], len = b.length * 8;
    b.push(0x80);
    while (b.length % 64 !== 56) b.push(0);
    for (let i = 7; i >= 0; i--) b.push(i > 3 ? 0 : (len >>> (i * 8)) & 255);
    const r = (x, k) => (x >>> k) | (x << (32 - k));
    for (let o = 0; o < b.length; o += 64) {
      const w = [];
      for (let i = 0; i < 16; i++) w[i] = (b[o + i * 4] << 24) | (b[o + i * 4 + 1] << 16) | (b[o + i * 4 + 2] << 8) | b[o + i * 4 + 3];
      for (let i = 16; i < 64; i++) {
        const s0 = r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      let [a, bb, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0;
      }
      [a, bb, c, d, e, f, g, h].forEach((v, i) => { H[i] = (H[i] + v) | 0; });
    }
    return H.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
  }
  document.addEventListener('DOMContentLoaded', () => {
    const f = document.createElement('form');
    f.id = 'gate';
    f.style.cssText = 'max-width:320px;margin:18vh auto;padding:24px;font:16px system-ui,sans-serif;display:grid;gap:12px';
    f.innerHTML = '<h1 style="margin:0;font-size:28px">Fisherman&#39;s Friend - Piedmont Edition</h1>' +
      '<label for="gate-pw">Password</label>' +
      '<input id="gate-pw" type="password" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" required style="font-size:16px;padding:10px;border-radius:6px;border:1px solid #888">' +
      '<button type="submit">Enter</button><p id="gate-err" role="alert" style="margin:0;color:#d9482b"></p>';
    document.body.prepend(f);
    f.querySelector('input').focus();
    f.addEventListener('submit', e => {
      e.preventDefault();
      const err = f.querySelector('#gate-err');
      try {
        // Not case sensitive, and ignores stray spaces from phone keyboards.
        const h = sha(f.querySelector('input').value.trim().toLowerCase());
        if (h !== PASSWORD_SHA256) { err.textContent = 'Wrong password.'; return; }
        try { localStorage.setItem(KEY, h); } catch (e) {}
        f.remove(); hide.remove();
        // Opened from a shared link (#w-<id>): go to that water now that the page is visible.
        if (location.hash) window.dispatchEvent(new HashChangeEvent('hashchange'));
      } catch (x) { err.textContent = 'Error: ' + x.message; }
    });
  });
})();
