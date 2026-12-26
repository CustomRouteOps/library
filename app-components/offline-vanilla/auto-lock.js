/*
 * auto-lock.js — lock an offline app after idle time or when the window is hidden.
 * Pairs with encrypted-vault.js: on lock, the live data is encrypted into memory and
 * wiped from the page; unlocking needs the password again.
 *
 * Usage:
 *   const lock = AutoLock({
 *     idleMinutes: () => 10,          // read each time, so a settings change applies at once
 *     lockOnHide: () => true,         // lock 30 s after the tab or window is hidden
 *     canLock: () => !!password,      // skip while there is nothing to protect
 *     onLock: async () => { blob = await Vault.encrypt(db, password, "my-app"); db = null; showLockScreen(); },
 *   });
 *   lock.now();      // "Lock now" button
 *   lock.unlocked(); // call after a successful unlock to restart the timer
 */
function AutoLock({idleMinutes = () => 10, lockOnHide = () => true, hiddenDelayMs = 30000, canLock = () => true, onLock}) {
  let idle = null, hidden = null, locked = false;
  const now = async () => { if (locked || !canLock()) return; locked = true; clearTimeout(idle); clearTimeout(hidden); await onLock(); };
  const reset = () => { clearTimeout(idle); if (!locked) idle = setTimeout(now, Math.max(1, idleMinutes()) * 60000); };
  ["mousemove", "keydown", "click", "touchstart", "scroll"].forEach(ev => document.addEventListener(ev, reset, {passive: true}));
  document.addEventListener("visibilitychange", () => {
    clearTimeout(hidden);
    if (document.hidden && lockOnHide() && !locked) hidden = setTimeout(now, hiddenDelayMs);
  });
  reset();
  return {now, reset, unlocked: () => { locked = false; reset(); }, isLocked: () => locked};
}
