/*
 * encrypted-vault.js — password-locked save/open for offline single-file apps.
 * No dependencies. Uses the browser's built-in Web Crypto API only.
 *   Key:    PBKDF2-SHA256, 310,000 iterations, 16-byte random salt
 *   Cipher: AES-256-GCM, 12-byte random IV (authenticated: a wrong password or a
 *           tampered file fails to decrypt instead of returning garbage)
 * Works from file:// and with a strict CSP (connect-src 'none').
 *
 * Usage:
 *   const text = await Vault.encrypt(dataObject, password, "my-app");
 *   Vault.download("my-app-2026-12-26.dat", text);
 *   const data = await Vault.decrypt(text, password, "my-app"); // throws OperationError on wrong password
 */
const Vault = (() => {
  const ITER = 310000;
  const b64 = buf => { let s = ""; new Uint8Array(buf).forEach(b => s += String.fromCharCode(b)); return btoa(s); };
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function key(password, salt) {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({name: "PBKDF2", salt, iterations: ITER, hash: "SHA-256"}, base, {name: "AES-GCM", length: 256}, false, ["encrypt", "decrypt"]);
  }
  async function encrypt(data, password, appId) {
    if (!window.crypto || !crypto.subtle) throw new Error("Web Crypto is not available in this browser.");
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({name: "AES-GCM", iv}, await key(password, salt), new TextEncoder().encode(JSON.stringify(data)));
    return JSON.stringify({app: appId, format: 1, kdf: "PBKDF2-SHA256-" + ITER, salt: b64(salt), iv: b64(iv), data: b64(ct)});
  }
  async function decrypt(text, password, appId) {
    const f = JSON.parse(text);
    if (appId && f.app !== appId) throw new Error("This file belongs to a different app.");
    const pt = await crypto.subtle.decrypt({name: "AES-GCM", iv: unb64(f.iv)}, await key(password, unb64(f.salt)), unb64(f.data));
    return JSON.parse(new TextDecoder().decode(pt));
  }
  function download(name, text, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], {type: type || "application/octet-stream"}));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  /* Password prompt in a native <dialog>. twice=true asks for confirmation and enforces minLen. */
  function askPassword({title = "Password", hint = "", twice = false, minLen = 8} = {}) {
    return new Promise(resolve => {
      const d = document.createElement("dialog");
      d.innerHTML = '<h3></h3><p></p><input type="password" autocomplete="off" placeholder="Password">' +
        (twice ? '<input type="password" autocomplete="off" placeholder="Type it again">' : "") +
        '<div class="err" style="color:#c4372f;min-height:20px"></div><div style="display:flex;gap:8px;justify-content:flex-end"><button data-x>Cancel</button><button data-ok>OK</button></div>';
      d.querySelector("h3").textContent = title; d.querySelector("p").textContent = hint;
      const [a, b] = d.querySelectorAll("input"), err = d.querySelector(".err");
      const done = v => { d.close(); d.remove(); resolve(v); };
      d.querySelector("[data-ok]").onclick = () => {
        if (!a.value) return;
        if (twice && a.value.length < minLen) { err.textContent = "Use at least " + minLen + " characters."; return; }
        if (twice && a.value !== b.value) { err.textContent = "The two don't match."; return; }
        done(a.value);
      };
      d.querySelector("[data-x]").onclick = () => done(null);
      d.addEventListener("keydown", e => { if (e.key === "Enter") d.querySelector("[data-ok]").click(); });
      document.body.appendChild(d); d.showModal(); a.focus();
    });
  }
  return {encrypt, decrypt, download, askPassword};
})();
