// Shared bits for content scripts. UI lives in a shadow root so page styles
// can't leak in and ours can't leak out.

export function mount(css: string) {
  const host = document.createElement("glasskit-ui");
  const root = host.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = css;
  root.append(style);
  document.documentElement.append(host);
  return { host, root };
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Non-secure pages: fall back to a temporary textarea.
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.cssText = "position:fixed;opacity:0;";
    document.body.append(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
}

export function toast(text: string, swatch?: string) {
  const { host, root } = mount(`
    :host { all: initial; }
    .toast { position: fixed; left: 50%; top: 20px; z-index: 2147483647; transform: translate(-50%, -8px);
      opacity: 0; transition: opacity .18s ease, transform .18s ease; display: flex; align-items: center; gap: 8px;
      padding: 9px 14px 9px 10px; border-radius: 999px; background: rgba(20,20,20,.92); color: #fff;
      font: 500 12.5px/1 -apple-system, system-ui, sans-serif; box-shadow: 0 8px 24px rgba(0,0,0,.25); }
    .toast.in { opacity: 1; transform: translate(-50%, 0); }
    .chip { width: 14px; height: 14px; border-radius: 50%; box-shadow: inset 0 0 0 1px rgba(255,255,255,.3); }
  `);
  const el = document.createElement("div");
  el.className = "toast";
  if (swatch) {
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.style.background = swatch;
    el.append(chip);
  }
  el.append(text);
  root.append(el);
  requestAnimationFrame(() => el.classList.add("in"));
  setTimeout(() => {
    el.classList.remove("in");
    setTimeout(() => host.remove(), 250);
  }, 1600);
}
