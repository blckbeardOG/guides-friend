# Old-address redirect

Publish this folder as its own GitHub Pages site on the **old** domain, so old links and installed copies forward to the new address.

1. Create a small repository (for example `ff-redirect`) and copy these files into its root: `index.html`, `404.html`, `sw.js`, `CNAME`.
2. In that repository's **Settings > Pages**, publish from the `main` branch root and set Custom domain to the old address (the one in `CNAME`). Its DNS record already points at GitHub, so nothing changes at the DNS host.
3. Tick **Enforce HTTPS** once it is offered.

What each file does:
- `index.html` and `404.html` forward every path to the same path on the new domain, keeping `#w-<id>` water links.
- `sw.js` replaces the old site's service worker, clears its caches and unregisters it, so phones that installed the app pick up the redirect.

To move domains again later, change `NEW` (and the two fallback links) in `index.html`, copy it to `404.html`, and put the old domain in `CNAME`.
