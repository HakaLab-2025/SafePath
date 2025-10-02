#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const bcd = require("@mdn/browser-compat-data");

const ROOT = process.cwd();
const FILES_TO_SCAN = [
  "background.js",
  "content_script.js",
  "baseline-client.js",
  "baseline-hook.js",
  "create_pom.js",
];

const TARGET_BROWSERS = ["chrome", "edge"];

const FEATURE_CATALOG = [
  {
    id: "ua-client-hints",
    label: "navigator.userAgentData",
    bcdPath: "api.NavigatorUAData",
    severity: "error",
    patterns: [/navigator\.userAgentData\b/],
  },
  {
    id: "chrome-runtime",
    label: "chrome.* APIs",
    severity: "chrome-only",
    ignoreInReport: true,
    patterns: [/chrome\.(?:runtime|storage|tabs|contextMenus|windows)/],
  },
  {
    id: "chrome-messaging",
    label: "chrome.runtime messaging",
    severity: "chrome-only",
    ignoreInReport: true,
    patterns: [/chrome\.runtime\.(?:sendMessage|onMessage)/],
  },
  {
    id: "chrome-storage",
    label: "chrome.storage",
    severity: "chrome-only",
    ignoreInReport: true,
    patterns: [/chrome\.storage\.(?:sync|local|session)/],
  },
  {
    id: "async-clipboard",
    label: "navigator.clipboard",
    bcdPath: "api.Clipboard",
    severity: "warn",
    patterns: [/navigator\.clipboard\.[a-zA-Z]+\b/],
  },
  {
    id: "intersection-observer",
    label: "IntersectionObserver",
    bcdPath: "api.IntersectionObserver",
    severity: "warn",
    patterns: [/new\s+IntersectionObserver\b/],
  },
  {
    id: "mutationobserver",
    label: "MutationObserver",
    bcdPath: "api.MutationObserver",
    severity: "warn",
    patterns: [/new\s+MutationObserver\b/],
  },
  {
    id: "domparser",
    label: "DOMParser",
    bcdPath: "api.DOMParser",
    severity: "info",
    patterns: [/new\s+DOMParser\b/],
  },
  {
    id: "fetch",
    label: "fetch",
    bcdPath: "api.fetch",
    severity: "info",
    patterns: [/\bfetch\s*\(/],
  },
  {
    id: "navigator-share",
    label: "navigator.share",
    bcdPath: "api.Navigator.share",
    severity: "warn",
    patterns: [/navigator\.share\b/],
  },
];

function getBCDNode(pathStr) {
  return pathStr.split(".").reduce((acc, key) => (acc && acc[key] ? acc[key] : null), bcd);
}

function summarizeSupport(compat) {
  const targets = TARGET_BROWSERS;
  const summary = {};
  for (const browser of targets) {
    const raw = compat?.support?.[browser];
    if (!raw) {
      summary[browser] = null;
      continue;
    }
    const entries = Array.isArray(raw) ? raw : [raw];
    const hit = entries.find((item) => item.version_added && item.version_added !== false);
    summary[browser] = hit ? String(hit.version_added) : null;
  }
  return summary;
}

async function loadWebFeatures() {
  const mod = await import("web-features");
  return mod.features || {};
}

function toBaselineStatus(raw) {
  if (raw === false) return "none";
  if (!raw) return "unknown";
  const value = String(raw).toLowerCase();
  if (["high", "low", "limited"].includes(value)) return value;
  return "unknown";
}

async function main() {
  const wfFeatures = await loadWebFeatures();

  const fileCache = new Map();
  for (const rel of FILES_TO_SCAN) {
    const abs = path.join(ROOT, rel);
    try {
      const content = await fs.readFile(abs, "utf8");
      fileCache.set(rel, content);
    } catch (error) {
      console.warn(`[baseline] No se pudo leer ${rel}:`, error.message);
    }
  }

  const findings = [];

  for (const feature of FEATURE_CATALOG) {
    const entry = wfFeatures[feature.id] || null;
    const baseline = toBaselineStatus(entry?.status?.baseline ?? entry?.status);

    let support = null;
    if (feature.bcdPath) {
      const node = getBCDNode(feature.bcdPath);
      const compat = node?.__compat || null;
      support = compat ? summarizeSupport(compat) : null;
    }

    for (const [rel, source] of fileCache.entries()) {
      for (const pattern of feature.patterns) {
        const matches = source.match(pattern);
        if (matches) {
          findings.push({
            file: rel,
            feature,
            baseline,
            support,
          });
          break;
        }
      }
    }
  }

  const report = findings.map((item) => {
    const { feature, baseline, support, file } = item;
    return {
      file,
      label: feature.label,
      baseline: feature.ignoreInReport ? "chrome-only" : baseline,
      severity: feature.severity,
      support,
      id: feature.id,
      chromeOnly: feature.ignoreInReport || false,
    };
  });

  const outputPath = path.join(ROOT, "public", "baseline-js-report.json");
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, JSON.stringify(report, null, 2), "utf8");

  const visibleRows = report.filter((row) => !row.chromeOnly);

  if (visibleRows.length === 0) {
    console.log("✅ No se detectaron APIs relevantes para Baseline en los archivos escaneados.");
    console.log(`📄 Reporte JSON: ${outputPath}`);
    return;
  }

  let hasBlocking = false;
  console.log("\nBaseline JS report\n==================");
  for (const row of visibleRows) {
    const supportText = row.support
      ? Object.entries(row.support)
          .map(([browser, version]) => `${browser}:${version ?? "?"}`)
          .join(", ")
      : "sin datos";
    const line = `- ${row.file} · ${row.label} · baseline=${row.baseline} · soporte=${supportText}`;
    if (row.severity === "error" && row.baseline !== "high") {
      hasBlocking = true;
      console.error("  ⚠️", line, "(bloqueante)");
    } else if (row.severity === "warn" && row.baseline === "none") {
      console.warn("  ⚠️", line);
    } else {
      console.log("  •", line);
    }
  }

  console.log(`\n📄 Reporte JSON: ${outputPath}`);

  if (hasBlocking) {
    console.error("\n❌ Se detectaron APIs fuera de Baseline obligatorio.");
    process.exit(1);
  }

  console.log("\n✅ Escaneo Baseline finalizado.");
}

main().catch((error) => {
  console.error("❌ Error ejecutando baseline-scan:", error);
  process.exit(1);
});
