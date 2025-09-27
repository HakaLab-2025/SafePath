// baseline-client.js (ES module)
const DATASET_PATH = "public/baseline-compat-min.json";
const TARGETS = { chrome: 109, edge: 109, firefox: 115, safari: 16 };

let __BASELINE_DATA = null;

// ==== HakaPath UI helpers (PEGAR AL INICIO) ====
function chromeMajor() {
  if (navigator.userAgentData?.brands) {
    const ch = navigator.userAgentData.brands.find(b => /Chrom(e|ium)/i.test(b.brand));
    if (ch?.version) return parseInt(ch.version.split('.')[0], 10);
  }
  const m = navigator.userAgent.match(/Chrom(e|ium)\/(\d+)/);
  return m ? parseInt(m[2], 10) : null;
}

function isSelectorChromeOK(sel) {
  if (!CSS.supports(`selector(${sel})`)) return { ok: false, reason: 'no-compila' };
  try { document.querySelector(sel); } catch {
    return { ok: false, reason: 'syntax-error' };
  }
  const v = chromeMajor();
  return { ok: true, chrome: v ?? null };
}

function setBadge(badgeEl, type, text) {
  // type: 'ok' | 'warn' | 'err' | 'neutral'
  badgeEl.classList.remove('badge-ok','badge-warn','badge-neutral','badge-err');
  badgeEl.classList.add(
    type === 'ok' ? 'badge-ok' :
    type === 'warn' ? 'badge-warn' :
    type === 'err' ? 'badge-err' : 'badge-neutral'
  );
  badgeEl.textContent = text;
}
// ==== /helpers ====


function versionLt(a, b) {
  if (a == null || b == null) return false;
  const pa = String(a).split(".").map(n => parseInt(n, 10));
  const pb = String(b).split(".").map(n => parseInt(n, 10));
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const xa = pa[i] ?? 0, xb = pb[i] ?? 0;
    if (Number.isNaN(xa) || Number.isNaN(xb)) return false;
    if (xa < xb) return true;
    if (xa > xb) return false;
  }
  return false;
}

async function loadBaselineData() {
  if (__BASELINE_DATA) return __BASELINE_DATA;
  const url = chrome.runtime.getURL(DATASET_PATH);
  const res = await fetch(url);
  __BASELINE_DATA = res.ok ? await res.json() : [];

  for (const item of __BASELINE_DATA) {
    const m = item.pattern && item.pattern.match(/^\/(.*)\/([gimsuy]*)$/);
    item._regex = m ? new RegExp(m[1], m[2]) : null;

    // Normaliza baseline faltante (IDs sing/plural)
    const id = item.wfId || "";
    const isHas = id === "css.selector.has" || id === "css.selectors.has";
    const isNthOf = id === "css.selector.nth-child-of" || id === "css.selectors.nth-child-of";
    const isContainer = id === "css.container-queries";
    if (item.baseline == null && (isHas || isNthOf || isContainer)) item.baseline = "limited";

    // Evita compat heredada irreal en nth-child-of
    if (isNthOf && item.support) {
      const ch = Number((item.support.chrome || "0").split(".")[0]);
      if (ch && ch < 30) item.support = null;
    }
  }
  return __BASELINE_DATA;
}

export async function checkLocatorAgainstBaseline(locator) {
  const data = await loadBaselineData();
  const hits = [];
  for (const feat of data) {
    if (feat._regex && feat._regex.test(locator)) {
      const baselineVal = (feat.baseline || "").toString().toLowerCase();
      const risk = {
        label: feat.label,
        baseline: feat.baseline,
        baselineLimited: baselineVal.includes("limited"),
        unsupported: []
      };
      if (feat.support) {
        for (const br of Object.keys(TARGETS)) {
          const min = feat.support[br];
          const tgt = TARGETS[br];
          if (!min) risk.unsupported.push(`${br}: unknown`);
          else if (versionLt(tgt, min)) risk.unsupported.push(`${br} < ${min}`);
        }
      }
      hits.push(risk);
    }
  }
  return hits;
}

export function paintBaselineBadge(slotIndex, risks) {
  const el = document.getElementById(`baselineBadge${slotIndex}`);
  if (!el) return;

  if (!risks || risks.length === 0) {
    el.classList.remove("badge-warn", "badge-neutral");
    el.classList.add("badge-ok");
    el.textContent = "Baseline: OK";
    el.title = "";
    return;
  }

  // peor severidad entre varias features
  const order = { "limited": 3, "low": 2, "high": 1, "": 0, "unknown": 0, null: 0, undefined: 0 };
  const worst = risks.reduce((acc, r) => {
    const b = (r?.baseline ?? "").toString().toLowerCase();
    return (order[b] ?? 0) > (order[acc] ?? 0) ? b : acc;
  }, "");

  el.classList.remove("badge-warn", "badge-neutral", "badge-ok");
  let label = "";
  if (worst === "limited") { el.classList.add("badge-warn"); label = "Baseline: Limited"; }
  else if (worst === "low") { el.classList.add("badge-neutral"); label = "Baseline: Low"; }
  else if (worst === "high") { el.classList.add("badge-ok"); label = "Baseline: High"; }
  else { el.classList.add("badge-neutral"); label = "Baseline: Unknown"; }

  const unsupportedTxt = risks.flatMap(r => r.unsupported || []).join(", ");
  el.textContent = unsupportedTxt ? `${label} · Compat: riesgo (${unsupportedTxt})` : label;
  el.title = risks.map(r => `${r.label}: baseline=${r.baseline ?? "desconocido"}`).join("\n");
}

export async function onLocatorSet(slotIndex, locatorStr) {
  const s = (locatorStr || "").trim();
  const isCss = s.startsWith("css=");
  if (!isCss) { // XPath → no aplica baseline CSS
    paintBaselineBadge(slotIndex, []); // Baseline OK/N/A
    return;
  }
  const css = s.slice(4);
  const risks = await checkLocatorAgainstBaseline(css);
  paintBaselineBadge(slotIndex, risks);
}



