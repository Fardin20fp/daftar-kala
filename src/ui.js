/* Icons, toasts, bottom sheets, and small browser utilities. */

const PATHS = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>',
  invoices: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 12h6M9 16h4"/>',
  box: '<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/>',
  building: '<path d="M4 21V6l8-3v18"/><path d="M12 21h8V10l-8-4"/><path d="M7 9h2M7 13h2M7 17h2"/>',
  sliders: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.4"/><circle cx="8" cy="17" r="2.4"/>',
  moon: '<path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
  "chevron-right": '<path d="M9 5l7 7-7 7"/>',
  "chevron-left": '<path d="M15 5l-7 7 7 7"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  share: '<path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M5 13v7h14v-7"/>',
  printer: '<path d="M7 8V3h10v5"/><rect x="3.5" y="8" width="17" height="8" rx="2"/><path d="M7 16h10v5H7z"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M15 5.5H6A1.5 1.5 0 0 0 4.5 7v9"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  send: '<path d="M3 11l18-8-8 18-2-8z"/>',
  download: '<path d="M12 3v12"/><path d="M7 11l5 5 5-5"/><path d="M4 20h16"/>',
  upload: '<path d="M12 16V4"/><path d="M7 8l5-5 5 5"/><path d="M4 20h16"/>',
  pencil: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  wallet: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H18a3 3 0 0 1 3 3v9a2 2 0 0 1-2 2H5.5A2.5 2.5 0 0 1 3 16.5z"/><path d="M16 12.5h2"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M4 18l5-5 3.5 3.5L16 13l4 4"/>',
  eye: '<path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="3"/>',
  filter: '<path d="M4 6h16l-6 7v6l-4-2v-4z"/>',
  alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17.2v.1"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  arrowLeft: '<path d="M20 12H4"/><path d="M10 6l-6 6 6 6"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  spark: '<path d="M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>',
  home: '<path d="M3.5 10.5 12 3.2l8.5 7.3"/><path d="M5.5 9.4V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.4"/><path d="M9.6 21v-6.2h4.8V21"/>',
  chart: '<path d="M3 20.2h18"/><path d="M6 20v-6M11 20V6.5M16 20v-9.5M21 20V3.6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7.2V12l3.2 2"/>',
  "check-circle": '<circle cx="12" cy="12" r="9"/><path d="M8.4 12.4l2.6 2.5 4.6-5.1"/>',
  phone: '<path d="M6.3 3.6h3.1l1.5 4-2 1.4a11.4 11.4 0 0 0 5.6 5.6l1.4-2 4 1.5v3.1a2.1 2.1 0 0 1-2.3 2.1A16.6 16.6 0 0 1 4.2 5.9a2.1 2.1 0 0 1 2.1-2.3Z"/>',
  "arrow-up-right": '<path d="M7 17 17 7"/><path d="M9.4 7H17v7.6"/>',
  grid: '<rect x="3.2" y="3.2" width="7.6" height="7.6" rx="2.2"/><rect x="13.2" y="3.2" width="7.6" height="7.6" rx="2.2"/><rect x="3.2" y="13.2" width="7.6" height="7.6" rx="2.2"/><rect x="13.2" y="13.2" width="7.6" height="7.6" rx="2.2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11.2V17"/><path d="M12 7.6v.1"/>',
  book: '<path d="M4.2 5.6A2.6 2.6 0 0 1 6.8 3H20v18H6.8a2.6 2.6 0 0 1-2.6-2.6z"/><path d="M8 3v18"/>',
  percent: '<path d="M19 5 5 19"/><circle cx="7.4" cy="7.4" r="2.4"/><circle cx="16.6" cy="16.6" r="2.4"/>',
  sort: '<path d="M7 4.4v15.2"/><path d="M7 19.6 4 16.6M7 19.6l3-3"/><path d="M14 6.4h7M14 11.4h5M14 16.4h3.2"/>',
  tag: '<path d="M3.4 11.6V3.6h8L21 13.2 13.2 21z"/><circle cx="7.6" cy="7.6" r="1.5"/>',
  "chevron-down": '<path d="M5 9l7 7 7-7"/>',
  refresh: '<path d="M20.2 12a8.2 8.2 0 1 1-2.6-6"/><path d="M20.4 3.6v5.2h-5.2"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  users: '<circle cx="9" cy="8.2" r="3.4"/><path d="M3 20.2c0-3.3 2.7-5.6 6-5.6s6 2.3 6 5.6"/><path d="M16.4 5.2a3 3 0 0 1 0 5.9M17.6 14.9c2.2.6 3.6 2.4 3.6 5.3"/>',
};

export function icon(name, extra = "") {
  const body = PATHS[name] || "";
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${
    extra ? ` class="${extra}"` : ""
  }>${body}</svg>`;
}

/* ---------------- toast ---------------- */

let toastTimer = 0;

/** پیام کوتاه؛ با action می‌توان دکمه‌ای مثل «بازگردانی» کنارش گذاشت. */
export function toast(message, kind = "", action = null) {
  const root = document.getElementById("toast-root");
  if (!root) return;
  root.innerHTML = `<div class="toast${kind === "bad" ? " toast--bad" : ""}">${message}${
    action ? `<button type="button" class="toast-act">${action.label}</button>` : ""
  }</div>`;
  const btn = root.querySelector(".toast-act");
  if (btn && action) {
    btn.addEventListener("click", () => {
      window.clearTimeout(toastTimer);
      root.innerHTML = "";
      action.fn();
    });
  }
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(
    () => {
      root.innerHTML = "";
    },
    action ? 6500 : 2800,
  );
}

/* ---------------- sheet ---------------- */

let closeCurrent = null;

export function openSheet({ title, body = "", footer = "", onMount }) {
  closeSheet();
  const root = document.getElementById("sheet-root");
  root.innerHTML = `
    <div class="sheet-overlay">
      <div class="sheet-panel" role="dialog" aria-modal="true">
        <div class="sheet-grab"></div>
        <div class="sheet-head">
          <h2 class="sheet-title">${title}</h2>
          <button type="button" class="icon-btn" data-sheet-close aria-label="بستن">${icon("x")}</button>
        </div>
        <div class="sheet-body">${body}</div>
        ${footer ? `<div class="sheet-foot">${footer}</div>` : ""}
      </div>
    </div>`;

  const overlay = root.querySelector(".sheet-overlay");
  const panel = root.querySelector(".sheet-panel");
  const api = {
    root,
    body: root.querySelector(".sheet-body"),
    footer: root.querySelector(".sheet-foot"),
    close: () => closeSheet(),
  };

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeSheet();
  });
  panel.querySelector("[data-sheet-close]").addEventListener("click", () => closeSheet());
  const onKey = (e) => {
    if (e.key === "Escape") closeSheet();
  };
  document.addEventListener("keydown", onKey);
  document.body.style.overflow = "hidden";

  closeCurrent = () => {
    document.removeEventListener("keydown", onKey);
    document.body.style.overflow = "";
    root.innerHTML = "";
    closeCurrent = null;
  };

  if (onMount) onMount(api);
  return api;
}

export function closeSheet() {
  if (closeCurrent) closeCurrent();
}

/* ---------------- preview frame ---------------- */

const previewWatchers = new WeakMap();

export function mountPreview(box, html, landscape) {
  if (!box) return;
  box.innerHTML = html;
  const sheet = box.firstElementChild;
  if (!sheet) return;
  const paint = () => {
    const baseW = landscape ? 1123 : 794;
    const scale = Math.max(box.clientWidth, 1) / baseW;
    const next = Math.ceil(sheet.offsetHeight * scale);
    sheet.style.transform = `scale(${scale})`;
    /* فقط وقتی ارتفاع واقعاً عوض شود می‌نویسیم تا حلقهٔ ResizeObserver رخ ندهد. */
    if (next > 0 && Math.abs((parseInt(box.style.height, 10) || 0) - next) > 1) {
      box.style.height = `${next}px`;
    }
  };
  requestAnimationFrame(paint);
  if (document.fonts?.ready) document.fonts.ready.then(paint).catch(() => {});
  if (!previewWatchers.has(box)) {
    const ro = new ResizeObserver(paint);
    ro.observe(box);
    previewWatchers.set(box, ro);
  }
}

/* ---------------- files ---------------- */

export async function saveFile(name, data) {
  const blob = data instanceof Blob ? data : new Blob([data], { type: name.endsWith(".json") ? "application/json" : "text/html" });
  try {
    const file = new File([blob], name, { type: blob.type || "application/octet-stream" });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      return "shared";
    }
  } catch (e) {
    if (e && e.name === "AbortError") return "abort";
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return "saved";
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

export async function shareText(text) {
  if (!navigator.share) return false;
  try {
    await navigator.share({ text });
    return true;
  } catch {
    return false;
  }
}

/** عکس امضا: زمینهٔ روشن حذف و به PNG شفاف تبدیل می‌شود. */
export function readSignature(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error("read"));
    fr.onload = () => {
      const im = new Image();
      im.onerror = () => reject(new Error("img"));
      im.onload = () => {
        const sc = Math.min(1, 420 / im.width, 170 / im.height);
        const cv = document.createElement("canvas");
        cv.width = Math.round(im.width * sc);
        cv.height = Math.round(im.height * sc);
        const cx = cv.getContext("2d");
        if (!cx) return reject(new Error("ctx"));
        cx.fillStyle = "#fff";
        cx.fillRect(0, 0, cv.width, cv.height);
        cx.drawImage(im, 0, 0, cv.width, cv.height);
        const id = cx.getImageData(0, 0, cv.width, cv.height);
        const px = id.data;
        for (let p = 0; p < px.length; p += 4) {
          const lum = ((px[p] ?? 0) + (px[p + 1] ?? 0) + (px[p + 2] ?? 0)) / 3;
          const al = lum > 205 ? 0 : Math.min(255, Math.round(((205 - lum) * 255) / 110));
          if (al === 0) {
            px[p] = 0;
            px[p + 1] = 0;
            px[p + 2] = 0;
          }
          px[p + 3] = al;
        }
        cx.putImageData(id, 0, 0);
        resolve(cv.toDataURL("image/png"));
      };
      im.src = String(fr.result);
    };
    fr.readAsDataURL(file);
  });
}

export function plateParts(plate) {
  return String(plate || "")
    .split(/[,،]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function escAttr(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => {
    if (c === "&") return "&amp;";
    if (c === "<") return "&lt;";
    if (c === ">") return "&gt;";
    if (c === '"') return "&quot;";
    return "&#39;";
  });
}
