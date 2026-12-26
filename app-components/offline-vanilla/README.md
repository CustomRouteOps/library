# Offline vanilla app components

Small, dependency-free pieces for single-file HTML apps that run offline (Tails, air-gapped laptops, `file://`) under a strict Content Security Policy. Copy the code inline into the app's `<script>` / `<style>`; nothing is loaded from the network.

| File | What it does |
|---|---|
| `encrypted-vault.js` | Password-locked save and open. PBKDF2-SHA256 (310k iterations) + AES-256-GCM via the browser's Web Crypto API. Save downloads a file; open reads one back. Includes a `<dialog>` password prompt. |
| `auto-lock.js` | Locks after idle minutes, and 30 seconds after the window is hidden. On lock the app encrypts its data into memory and clears the page. |
| `charge-account.js` | Customer charge accounts: balance (opening balance + on-account sales − payments), past due with payments applied oldest first against payment terms, credit available and an over-limit check. Pure functions. |
| `notion-table.js` + `notion-table.css` | Notion-style database table: sortable headers, search, colored pills, "auto" badge for calculated columns, click a row to open it, "+ New" row. Light and dark. |

Recommended CSP for apps built with these:

```html
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; form-action 'none'; base-uri 'none'">
```

Why no third-party crypto library: Web Crypto is built into every current browser, is audited, and needs no download, so it keeps the app offline and adds nothing to trust. Libraries such as libsodium.js or Argon2 WASM are worth it only if you need Argon2 key stretching; they would have to be inlined (about 200 KB).

First used in: Dairy Tracker (CROS, Dec 2026).
