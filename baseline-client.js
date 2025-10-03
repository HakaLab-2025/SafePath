// baseline-client.js (ES module)
const DATASET_PATH = "public/baseline-compat-min.json";
const TARGETS = { chrome: 109, edge: 109, firefox: 115, safari: 16 };

let __BASELINE_DATA = null;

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

const BASELINE_STATE_CLASSES = [
  "baseline-state-ok",
  "baseline-state-warn",
  "baseline-state-neutral",
  "baseline-state-na",
];

const BASELINE_MESSAGES = {
  ok: "Baseline ✓ Widely available across major browsers.",
  limited: "Baseline ⚠ Limited support across major browsers.",
  low: "Baseline ⚠ Partial support across major browsers.",
  unknown: "Baseline ? Compatibility unknown.",
  na: "Baseline ✕ Not evaluated for XPath selectors.",
  missing: "Baseline ? CSS selector not available for this slot.",
};

function resolveInputElement(slotIndex, variant) {
  if (variant === 'css') {
    return document.getElementById(`css${slotIndex}`);
  }
  return document.getElementById(`xpath${slotIndex}`);
}

function applyTooltip(el, text) {
  if (!el) return;
  const tooltipText = (text || "").trim();
  if (tooltipText) {
    el.setAttribute("title", tooltipText);
    el.setAttribute("data-bs-title", tooltipText);
  } else {
    el.removeAttribute("title");
    el.removeAttribute("data-bs-title");
  }

  const Tooltip = window?.bootstrap?.Tooltip;
  if (!Tooltip) return;

  let instance = Tooltip.getInstance(el);
  if (!tooltipText) {
    if (instance) instance.dispose();
    return;
  }

  if (!instance) {
    instance = new Tooltip(el, { trigger: "hover", placement: "auto" });
  }

  if (typeof instance.setContent === "function") {
    instance.setContent({ '.tooltip-inner': tooltipText });
  } else if (instance.tip?.querySelector) {
    const inner = instance.tip.querySelector('.tooltip-inner');
    if (inner) inner.textContent = tooltipText;
  }
}

function paintBaselineState(slotIndex, variant, state) {
  const input = resolveInputElement(slotIndex, variant);
  if (!input) return;

  input.classList.remove(...BASELINE_STATE_CLASSES);

  const { className, title } = state;
  if (className) input.classList.add("baseline-state", className);
  else input.classList.add("baseline-state");

  applyTooltip(input, title);
}

function buildDetailFromRisks(risks) {
  if (!risks || risks.length === 0) return "";
  return risks
    .map((risk) => {
      const unsupported = (risk.unsupported || []).join(', ');
      if (unsupported) {
        return `${risk.label}: ${unsupported}`;
      }
      if (risk.baseline) {
        return `${risk.label}: baseline ${risk.baseline}`;
      }
      return risk.label;
    })
    .join(' • ');
}

export function paintBaselineBadge(slotIndex, variant, risks) {
  if (variant !== 'css') {
    paintBaselineState(slotIndex, variant, {
      className: "baseline-state-na",
      title: BASELINE_MESSAGES.na,
    });
    return;
  }

  if (risks === null) {
    paintBaselineState(slotIndex, variant, {
      className: "baseline-state-neutral",
      title: BASELINE_MESSAGES.missing,
    });
    return;
  }

  if (!risks || risks.length === 0) {
    paintBaselineState(slotIndex, variant, {
      className: "baseline-state-ok",
      title: BASELINE_MESSAGES.ok,
    });
    return;
  }

  const order = { "limited": 3, "low": 2, "high": 1, "": 0, "unknown": 0, null: 0, undefined: 0 };
  const worst = risks.reduce((acc, r) => {
    const b = (r?.baseline ?? "").toString().toLowerCase();
    return (order[b] ?? 0) > (order[acc] ?? 0) ? b : acc;
  }, "");

  let className = "baseline-state-neutral";
  let severity = "unknown";

  if (worst === "limited") {
    className = "baseline-state-warn";
    severity = "limited";
  } else if (worst === "low") {
    className = "baseline-state-neutral";
    severity = "low";
  } else if (worst === "high") {
    className = "baseline-state-ok";
    severity = "ok";
  }

  const detail = buildDetailFromRisks(risks);
  const baseMessage = BASELINE_MESSAGES[severity] || BASELINE_MESSAGES.unknown;
  const tooltip = detail ? `${baseMessage} (${detail})` : baseMessage;

  paintBaselineState(slotIndex, variant, { className, title: tooltip });
}

export async function onLocatorSet({ slotIndex, locator, variant }) {
  const s = (locator || "").trim();
  if (!s) {
    paintBaselineBadge(slotIndex, variant, null);
    return;
  }

  if (variant !== 'css') {
    paintBaselineBadge(slotIndex, variant, null);
    return;
  }

  const css = s.startsWith('css=') ? s.slice(4) : s;
  if (!css) {
    paintBaselineBadge(slotIndex, variant, []);
    return;
  }
  const risks = await checkLocatorAgainstBaseline(css);
  paintBaselineBadge(slotIndex, variant, risks);
}
