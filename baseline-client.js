// baseline-client.js (ES module)
const CSS_DATASET_PATH = "public/baseline-compat-min.json";
const HTML_DATASET_PATH = "public/baseline-html-compat.min.json";

const TARGETS = { chrome: 109, edge: 109, firefox: 115, safari: 16 };

let __CSS_BASELINE_DATA = null;
let __HTML_BASELINE_MAP = null;

const SEVERITY_ORDER = { limited: 3, low: 2, high: 1, "": 0, unknown: 0, null: 0, undefined: 0 };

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
  na: "Baseline ✕ Not evaluated.",
  missing_css: "Baseline ? CSS selector not available for this slot.",
  missing_html: "Baseline ? HTML compatibility data unavailable.",
  html_ok: "Baseline ✓ Standard HTML usage.",
};

function versionLt(a, b) {
  if (a == null || b == null) return false;
  const pa = String(a).split(".").map(n => parseInt(n, 10));
  const pb = String(b).split(".").map(n => parseInt(n, 10));
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const xa = pa[i] ?? 0;
    const xb = pb[i] ?? 0;
    if (Number.isNaN(xa) || Number.isNaN(xb)) return false;
    if (xa < xb) return true;
    if (xa > xb) return false;
  }
  return false;
}

async function loadCssBaselineData() {
  if (__CSS_BASELINE_DATA) return __CSS_BASELINE_DATA;
  const url = chrome.runtime.getURL(CSS_DATASET_PATH);
  const res = await fetch(url);
  __CSS_BASELINE_DATA = res.ok ? await res.json() : [];

  for (const item of __CSS_BASELINE_DATA) {
    const m = item.pattern && item.pattern.match(/^\/(.*)\/([gimsuy]*)$/);
    item._regex = m ? new RegExp(m[1], m[2]) : null;

    const id = item.wfId || "";
    const isHas = id === "css.selector.has" || id === "css.selectors.has";
    const isNthOf = id === "css.selector.nth-child-of" || id === "css.selectors.nth-child-of";
    const isContainer = id === "css.container-queries";
    if (item.baseline == null && (isHas || isNthOf || isContainer)) item.baseline = "limited";

    if (isNthOf && item.support) {
      const ch = Number((item.support.chrome || "0").split(".")[0]);
      if (ch && ch < 30) item.support = null;
    }
  }
  return __CSS_BASELINE_DATA;
}

async function loadHtmlBaselineData() {
  if (__HTML_BASELINE_MAP) return __HTML_BASELINE_MAP;
  const url = chrome.runtime.getURL(HTML_DATASET_PATH);
  const res = await fetch(url);
  if (!res.ok) {
    __HTML_BASELINE_MAP = new Map();
    return __HTML_BASELINE_MAP;
  }
  const data = await res.json();
  const map = new Map();
  for (const entry of data) {
    if (entry?.id) {
      map.set(entry.id, entry);
    }
  }
  __HTML_BASELINE_MAP = map;
  return __HTML_BASELINE_MAP;
}

export async function checkCssLocatorAgainstBaseline(locator) {
  const data = await loadCssBaselineData();
  const hits = [];
  for (const feat of data) {
    if (feat._regex && feat._regex.test(locator)) {
      const baselineVal = (feat.baseline || "").toString().toLowerCase();
      const risk = {
        label: feat.label,
        baseline: feat.baseline,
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
      risk.severity = (baselineVal && SEVERITY_ORDER[baselineVal]) ? baselineVal : "unknown";
      hits.push(risk);
    }
  }
  return hits;
}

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

function worstSeverity(risks) {
  return risks.reduce((acc, r) => {
    const key = (r?.baseline ?? "").toString().toLowerCase();
    return (SEVERITY_ORDER[key] ?? 0) > (SEVERITY_ORDER[acc] ?? 0) ? key : acc;
  }, "");
}

function formatTooltip(severityKey, risks, fallbackMessage) {
  const baseMessage = BASELINE_MESSAGES[severityKey] || fallbackMessage;
  const detail = buildDetailFromRisks(risks);
  return detail ? `${baseMessage} (${detail})` : baseMessage;
}

function paintCssBaseline(slotIndex, risks) {
  if (risks === null) {
    paintBaselineState(slotIndex, 'css', {
      className: "baseline-state-neutral",
      title: BASELINE_MESSAGES.missing_css,
    });
    return;
  }

  if (!risks || risks.length === 0) {
    paintBaselineState(slotIndex, 'css', {
      className: "baseline-state-ok",
      title: BASELINE_MESSAGES.ok,
    });
    return;
  }

  const worst = worstSeverity(risks);
  let className = "baseline-state-neutral";
  let severity = worst || "unknown";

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

  const tooltip = formatTooltip(severity, risks, BASELINE_MESSAGES.unknown);
  paintBaselineState(slotIndex, 'css', { className, title: tooltip });
}

function mergeRisks(existing, incoming) {
  const existingSeverity = (existing.baseline || '').toString().toLowerCase();
  const incomingSeverity = (incoming.baseline || '').toString().toLowerCase();
  const resultSeverity = (SEVERITY_ORDER[incomingSeverity] ?? 0) > (SEVERITY_ORDER[existingSeverity] ?? 0)
    ? incoming.baseline
    : existing.baseline;

  const unsupported = Array.from(new Set([...(existing.unsupported || []), ...(incoming.unsupported || [])]));
  return {
    label: existing.label,
    baseline: resultSeverity,
    unsupported
  };
}

async function checkXPathAgainstHtmlBaseline(locator) {
  const map = await loadHtmlBaselineData();
  if (!map || map.size === 0) return null;

  const features = parseXPathFeatures(locator);
  const risksMap = new Map();

  const record = (id) => {
    if (!id) return;
    const entry = map.get(id);
    if (!entry) return;

    const risk = {
      label: entry.label,
      baseline: entry.baseline,
      unsupported: []
    };

    if (entry.support) {
      for (const br of Object.keys(TARGETS)) {
        const min = entry.support[br];
        const tgt = TARGETS[br];
        if (!min) risk.unsupported.push(`${br}: unknown`);
        else if (versionLt(tgt, min)) risk.unsupported.push(`${br} < ${min}`);
      }
    }

    if (risksMap.has(entry.id)) {
      const merged = mergeRisks(risksMap.get(entry.id), risk);
      risksMap.set(entry.id, merged);
    } else {
      risksMap.set(entry.id, risk);
    }
  };

  for (const el of features.elements) {
    if (el && el !== '*') {
      record(`html.elements.${el}`);
    }
  }

  for (const { element, attribute } of features.attributes) {
    if (!attribute) continue;
    if (element && element !== '*') {
      record(`html.elements.${element}.${attribute}`);
    }
    record(`html.global_attributes.${attribute}`);
  }

  return Array.from(risksMap.values());
}

function parseXPathFeatures(xpath) {
  const elements = new Set();
  const attributes = [];
  let lastElement = '*';
  const len = xpath.length;

  function skipWhitespace(index) {
    while (index < len && /\s/.test(xpath[index])) index++;
    return index;
  }

  function readName(index) {
    index = skipWhitespace(index);
    if (index >= len) return { name: null, end: index };
    if (xpath[index] === '*') {
      return { name: '*', end: index + 1 };
    }
    if (!/[A-Za-z_]/.test(xpath[index])) return { name: null, end: index };
    let end = index + 1;
    while (end < len && /[A-Za-z0-9_:-]/.test(xpath[end])) end++;
    return { name: xpath.slice(index, end).toLowerCase(), end };
  }

  let i = 0;
  while (i < len) {
    if (xpath[i] === '/') {
      let j = i;
      while (j < len && xpath[j] === '/') j++;
      const { name, end } = readName(j);
      if (name) {
        lastElement = name;
        if (name !== '*') elements.add(name);
        i = end;
        continue;
      }
      i = j;
      continue;
    }

    if (xpath[i] === ':' && xpath[i + 1] === ':') {
      const { name, end } = readName(i + 2);
      if (name) {
        lastElement = name;
        if (name !== '*') elements.add(name);
        i = end;
        continue;
      }
    }

    if (xpath[i] === '@') {
      const { name, end } = readName(i + 1);
      if (name) {
        attributes.push({ element: lastElement || '*', attribute: name });
        i = end;
        continue;
      }
    }

    i++;
  }

  return {
    elements: Array.from(elements),
    attributes
  };
}

function paintHtmlBaseline(slotIndex, risks) {
  if (risks === null) {
    paintBaselineState(slotIndex, 'xpath', {
      className: "baseline-state-neutral",
      title: BASELINE_MESSAGES.missing_html,
    });
    return;
  }

  if (!risks || risks.length === 0) {
    paintBaselineState(slotIndex, 'xpath', {
      className: "baseline-state-ok",
      title: BASELINE_MESSAGES.html_ok,
    });
    return;
  }

  const worst = worstSeverity(risks);
  let className = "baseline-state-neutral";
  let severity = worst || "unknown";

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

  const tooltip = formatTooltip(severity, risks, BASELINE_MESSAGES.unknown);
  paintBaselineState(slotIndex, 'xpath', { className, title: tooltip });
}

export async function onLocatorSet({ slotIndex, locator, variant }) {
  const s = (locator || "").trim();
  if (!s) {
    paintBaselineBadge(slotIndex, variant, null);
    return;
  }

  if (variant === 'css') {
    const css = s.startsWith('css=') ? s.slice(4) : s;
    if (!css) {
      paintBaselineState(slotIndex, 'css', {
        className: "baseline-state-neutral",
        title: BASELINE_MESSAGES.missing_css,
      });
      return;
    }
    const risks = await checkCssLocatorAgainstBaseline(css);
    paintCssBaseline(slotIndex, risks);
    return;
  }

  if (variant === 'xpath') {
    const risks = await checkXPathAgainstHtmlBaseline(s);
    paintHtmlBaseline(slotIndex, risks);
    return;
  }

  paintBaselineState(slotIndex, variant, {
    className: "baseline-state-neutral",
    title: BASELINE_MESSAGES.unknown,
  });
}

export function paintBaselineBadge(slotIndex, variant, risks) {
  if (variant === 'css') {
    paintCssBaseline(slotIndex, risks);
    return;
  }
  if (variant === 'xpath') {
    paintHtmlBaseline(slotIndex, risks);
    return;
  }
  paintBaselineState(slotIndex, variant, {
    className: "baseline-state-neutral",
    title: BASELINE_MESSAGES.unknown,
  });
}
