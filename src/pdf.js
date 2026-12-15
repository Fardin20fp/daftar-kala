/* ساخت تصویر و PDF از قالب A4 — html2canvas + jsPDF با چند CDN جایگزین. */
import { slugTitle } from "./model.js";
import { printHtml, sheetHTML } from "./sheet.js";

const H2C = [
  "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js",
  "https://unpkg.com/html2canvas@1.4.1/dist/html2canvas.min.js",
];

const JSPDF = [
  "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js",
  "https://unpkg.com/jspdf@2.5.1/dist/jspdf.umd.min.js",
];

const pending = new Map();

function loadOne(url) {
  if (pending.has(url)) return pending.get(url);
  const p = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = url;
    s.async = true;
    s.onload = () => resolve(url);
    s.onerror = () => reject(new Error("load"));
    document.head.appendChild(s);
  });
  pending.set(url, p);
  return p;
}

async function loadAny(urls) {
  let last = null;
  for (const url of urls) {
    try {
      return await loadOne(url);
    } catch (err) {
      last = err;
    }
  }
  throw last || new Error("load");
}

async function html2canvasLib() {
  if (window.html2canvas) return window.html2canvas;
  await loadAny(H2C);
  if (!window.html2canvas) throw new Error("html2canvas");
  return window.html2canvas;
}

async function jsPdfLib() {
  if (window.jspdf?.jsPDF) return window.jspdf.jsPDF;
  await loadAny(JSPDF);
  const ctor = window.jspdf?.jsPDF;
  if (!ctor) throw new Error("jspdf");
  return ctor;
}

const PAGE_PX = {
  portrait: { w: 794, h: 1123 },
  landscape: { w: 1123, h: 794 },
};

/* سقف پیکسل کانواس آیفون؛ بالاتر از این، مرورگر تصویر را خالی می‌کند. */
const MAX_PIXELS = 15e6;

/**
 * قالب را بیرون از دید می‌سازد.
 * اگر بلندتر از یک صفحه بود، اول نسخهٔ «جمع‌وجور» را امتحان می‌کند (فونت و فاصله‌های کمتر).
 */
async function capture(inv, settings, companies) {
  const canvas = await html2canvasLib();
  try {
    await document.fonts.ready;
  } catch {
    /* فونت آماده نشد، با فونت جایگزین ادامه می‌دهیم */
  }

  const landscape = inv.orientation === "landscape";
  const page = landscape ? PAGE_PX.landscape : PAGE_PX.portrait;

  const host = document.createElement("div");
  host.style.cssText = `position:fixed;left:-10000px;top:0;width:${page.w}px;background:#ffffff;z-index:-1`;
  host.innerHTML = sheetHTML(inv, settings, companies);
  document.body.appendChild(host);

  try {
    const el = host.firstElementChild;
    let compact = false;
    if (el.offsetHeight > page.h + 2) {
      el.classList.add("compact");
      compact = true;
    }
    const height = Math.max(el.offsetHeight, 1);

    let scale = 2;
    if (page.w * height * scale * scale > MAX_PIXELS) {
      scale = Math.max(1, Math.sqrt(MAX_PIXELS / (page.w * height)));
    }

    const cv = await canvas(el, {
      scale,
      backgroundColor: "#ffffff",
      logging: false,
      useCORS: true,
    });
    return { canvas: cv, pageW: page.w, pageH: page.h, height, compact };
  } finally {
    host.remove();
  }
}

/** تصویر کامل قالب (برای PNG). */
export async function buildCanvas(inv, settings, companies) {
  return (await capture(inv, settings, companies)).canvas;
}

export function canvasToBlob(cv, type = "image/png", quality) {
  return new Promise((resolve, reject) => {
    cv.toBlob((b) => (b ? resolve(b) : reject(new Error("blob"))), type, quality);
  });
}

/**
 * PDF واقعی A4. تا جایی که خوانا بماند همهٔ ردیف‌ها را در یک صفحه جا می‌دهد؛
 * اگر بیشتر از دو برابر یک صفحه شد، چندصفحه‌ای می‌شود.
 */
export async function buildPdf(inv, settings, companies) {
  const JsPDF = await jsPdfLib();
  const { canvas: cv } = await capture(inv, settings, companies);
  const landscape = inv.orientation === "landscape";
  const pdf = new JsPDF({ unit: "mm", format: "a4", orientation: landscape ? "landscape" : "portrait" });

  const pageWMm = landscape ? 297 : 210;
  const pageHMm = landscape ? 210 : 297;
  const imgH = (cv.height * pageWMm) / cv.width;
  const img = cv.toDataURL("image/jpeg", 0.92);

  if (imgH <= pageHMm + 0.5) {
    pdf.addImage(img, "JPEG", 0, 0, pageWMm, imgH);
  } else {
    const fit = pageHMm / imgH;
    if (fit >= 0.5) {
      /* یک صفحه: کمی کوچک‌تر، وسط‌چین. */
      const w = pageWMm * fit;
      pdf.addImage(img, "JPEG", (pageWMm - w) / 2, 0, w, pageHMm);
    } else {
      const pages = Math.max(1, Math.ceil(imgH / pageHMm - 0.001));
      pdf.addImage(img, "JPEG", 0, 0, pageWMm, imgH);
      for (let p = 1; p < pages; p++) {
        pdf.addPage();
        pdf.addImage(img, "JPEG", 0, 0 - pageHMm * p, pageWMm, imgH);
      }
    }
  }

  try {
    pdf.setProperties({ title: slugTitle(inv, companies), creator: "صورت‌حساب" });
  } catch {
    /* این نسخه از jsPDF این را ندارد */
  }

  return pdf.output("blob");
}

export function pdfName(inv, companies) {
  return `${slugTitle(inv, companies)}.pdf`;
}

/**
 * سند A4 را در پنجرهٔ تازه باز می‌کند تا با دکمهٔ خودش چاپ یا «ذخیره به PDF» شود.
 * اول همین سند را داخل پنجرهٔ تازه می‌نویسیم (نشانی blob در سافاری آیفون
 * گاهی باز نمی‌شود و خطای WebKit می‌دهد)؛ اگر پنجرهٔ تازه مسدود شود،
 * همان سند را در iframe چاپ می‌کنیم.
 */
export function openPrintDoc(inv, settings, companies) {
  const doc = printHtml(inv, settings, companies);

  let win = null;
  try {
    win = window.open("", "_blank");
  } catch {
    win = null;
  }
  if (win) {
    try {
      win.document.open();
      win.document.write(doc);
      win.document.close();
      return true;
    } catch {
      /* نوشتن در پنجره ممکن نشد؛ iframe را امتحان می‌کنیم */
    }
  }

  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;left:-20px;top:0;width:2px;height:2px;border:0;opacity:0";
  document.body.appendChild(frame);
  try {
    const d = frame.contentWindow.document;
    d.open();
    d.write(doc);
    d.close();
  } catch {
    frame.remove();
    return false;
  }
  setTimeout(() => {
    try {
      frame.contentWindow.focus();
      frame.contentWindow.print();
    } catch {
      /* چاپ در دسترس نبود */
    }
    setTimeout(() => frame.remove(), 90000);
  }, 700);
  return true;
}
