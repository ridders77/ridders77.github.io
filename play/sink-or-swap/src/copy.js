// Copy text. Some places block the modern way, so there is an old-fashioned fallback. Tells you whether it worked.
export async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* try the old way */ }
  const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.append(t); t.focus(); t.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch { /* not allowed here */ } t.remove(); return ok;
}
