// scripts/extract-compat.mjs
// Distila un JSON chico con Baseline (web-features) + compat (BCD) para features usadas en locators.

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);

const args = process.argv.slice(2);
const isCheckMode = args.includes("--check");

// Cargas robustas (evitan assert { type: "json" } y cambios de empaquetado)
const bcd = require("@mdn/browser-compat-data"); // objeto grande

async function loadWebFeatures() {
  try {
    return require("web-features");
  } catch (error) {
    if (error?.code === "ERR_REQUIRE_ESM") {
      const mod = await import("web-features");
      return mod?.default ?? mod;
    }
    throw error;
  }
}

const wf = await loadWebFeatures();               // puede variar según versión

// --- Normalizador de web-features ---
function normalizeWebFeatures(mod) {
  // posibles formas:
  // 1) mod = [ ...features ]
  // 2) mod = { features: [ ... ] }
  // 3) mod = { default: { features: [ ... ] } }
  // 4) mod = { default: [ ... ] }
  if (Array.isArray(mod)) return mod;
  if (mod && Array.isArray(mod.features)) return mod.features;
  if (mod && mod.default) {
    if (Array.isArray(mod.default)) return mod.default;
    if (Array.isArray(mod.default.features)) return mod.default.features;
  }
  // como último intento, algunos paquetes exponen .data o similar
  if (mod && Array.isArray(mod.data)) return mod.data;
  return []; // fallback seguro
}

const WF_FEATURES = normalizeWebFeatures(wf);

// === Catálogo: patrones que nos interesa detectar en locators CSS ======================
const CATALOG = [
  {
    label: ":has()",
    pattern: /:has\s*\(/i,
    wfId: "css.selectors.has",     // id en web-features
    bcdPath: "css.selectors.has"   // ruta en @mdn/browser-compat-data
  },
  {
    label: ":nth-child(... of S)",
    pattern: /:nth-(?:last-)?child\s*\([^)]*\bof\b/i,
    wfId: "css.selectors.nth-child-of",
    bcdPath: "css.selectors.nth-child" // la variante "of S" está documentada bajo nth-child
  },
  {
    label: "Container queries (@container)",
    pattern: /@container\b|:container\b|:state\(/i,
    wfId: "css.container-queries",
    bcdPath: "css.at-rules.container"
  },
  {
    label: ":has-text() (Playwright)",
    pattern: /:has-text\s*\(/i,
    wfId: null,
    bcdPath: null
  }
];

// --- Utilidades BCD ---
function getBCDNode(pathStr) {
  return pathStr.split(".").reduce((acc, key) => (acc && acc[key] ? acc[key] : null), bcd);
}

function summarizeSupport(compat) {
  const browsers = ["chrome", "edge", "firefox", "safari"];
  const out = {};
  for (const br of browsers) {
    const s = compat?.support?.[br];
    if (!s) { out[br] = null; continue; }
    const arr = Array.isArray(s) ? s : [s];
    const hit = arr.find(x => x.version_added && x.version_added !== false);
    out[br] = hit ? String(hit.version_added) : null;
  }
  return out;
}

// --- Index web-features por id ---
const wfIdx = new Map();
for (const f of WF_FEATURES) {
  // estructura típica: { id, name, status: { baseline: "limited"|"high"|"low"|... }, ... }
  if (f && f.id) wfIdx.set(f.id, f);
}

// --- Armar dataset destilado ---
const distilled = [];

for (const it of CATALOG) {
  let baseline = null;
  if (it.wfId && wfIdx.has(it.wfId)) {
    const feat = wfIdx.get(it.wfId);
    // según versión, baseline puede estar en feat.status.baseline o feat.status
    baseline = feat?.status?.baseline ?? feat?.status ?? null;
  }

  let support = null;
  if (it.bcdPath) {
    const node = getBCDNode(it.bcdPath);
    const compat = node?.__compat || null;
    support = compat ? summarizeSupport(compat) : null;
  }

  distilled.push({
    label: it.label,
    wfId: it.wfId,
    baseline,          // "limited" | "high" | "low" | null (según dataset actual)
    bcdPath: it.bcdPath,
    support,           // { chrome, edge, firefox, safari } con versiones mínimas o null
    pattern: String(it.pattern) // guardamos el regex como string para reconstruir en runtime
  });
}

// --- Escribir archivo de salida o validar ---
const outDir = path.join(process.cwd(), "public");
const outFile = path.join(outDir, "baseline-compat.min.json");
const outputJSON = JSON.stringify(distilled);

if (isCheckMode) {
  if (!fs.existsSync(outFile)) {
    console.error("❌ No se encontró", outFile, "— ejecuta `node scripts/extract-compat.mjs` para generarlo.");
    process.exit(1);
  }

  const previous = fs.readFileSync(outFile, "utf8").trim();
  if (previous !== outputJSON) {
    console.error("❌ El dataset Baseline está desactualizado. Ejecuta `node scripts/extract-compat.mjs` o `npm run build` y comitea los cambios.");
    process.exit(1);
  }

  console.log("✅ Baseline dataset up to date.");
  process.exit(0);
}

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outFile, outputJSON);
console.log("✅ Generated", outFile);
