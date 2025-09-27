// baseline-hook.js
import { onLocatorSet } from "./baseline-client.js";

document.addEventListener("DOMContentLoaded", () => {
  const lastVals = { 1: "", 2: "", 3: "", 4: "" };

  function wireSlot(n) {
    const input = document.getElementById(`xpath${n}`);
    const btnCount = document.getElementById(`btnCantRes${n}`);
    const tick = async () => {
      const v = (input?.value ?? "").trim();
      if (v !== lastVals[n]) { lastVals[n] = v; await onLocatorSet(n, v); }
    };
    btnCount?.addEventListener("click", tick);
    tick();
    return tick;
  }

  const ticks = [1,2,3,4].map(wireSlot);
  setInterval(() => { ticks.forEach(fn => fn()); }, 500); // detecta cambios programáticos
});

// === CSS Mode: persistencia en storage ===
(function setupCssMode() {
  chrome.storage.sync.get({ cssMode: false }, ({ cssMode }) => {
    const el = document.getElementById("cssModeSwitch");
    if (el) el.checked = !!cssMode;
  });

  document.addEventListener("change", (ev) => {
    if (ev.target && ev.target.id === "cssModeSwitch") {
      chrome.storage.sync.set({ cssMode: !!ev.target.checked });
    }
  });
})();

// baseline-hook.js (en el contexto de background.html, sí hay document)
document.addEventListener("DOMContentLoaded", () => {
  const el = document.getElementById("cssModeSwitch");
  if (el) {
    chrome.storage.sync.get({ cssMode: false }, ({ cssMode }) => { el.checked = !!cssMode; });
    el.addEventListener("change", () => chrome.storage.sync.set({ cssMode: !!el.checked }));
  }
});

// opcional: para pintar el POM al abrir
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === "setPOM") {
    const ta = document.getElementById('textoArea_POM');
    if (ta) ta.value = msg.value || "";
  }
});

// Recibe los candidatos del SW y actualiza los 4 slots del popup
chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type !== 'HakaPath.cssCandidates') return;
  const { c1, c2, c3, c4, cssMode } = msg.payload || {};

  const i1 = document.getElementById('xpath1');
  const i2 = document.getElementById('xpath2');
  const i3 = document.getElementById('xpath3');
  const i4 = document.getElementById('xpath4');

  // Si vienes en modo XPath, solo resetea badges vía onLocatorSet con valores vacíos
  if (!cssMode) {
    if (typeof onLocatorSet === "function") {
      onLocatorSet(1, "");
      onLocatorSet(2, "");
      onLocatorSet(3, "");
      onLocatorSet(4, "");
    }
    return;
  }

  // Rellenar inputs (ya deben venir como "css=...")
  if (i1 && c1) i1.value = c1;
  if (i2 && c2) i2.value = c2;
  if (i3 && c3) i3.value = c3;
  if (i4 && c4) i4.value = c4;

  // Delega el pintado de badges al cliente baseline que ya tienes
  if (typeof onLocatorSet === "function") {
    onLocatorSet(1, c1 || "");
    onLocatorSet(2, c2 || "");
    onLocatorSet(3, c3 || ""); // aquí baseline marcará OK si corresponde
    onLocatorSet(4, c4 || ""); // aquí baseline detectará :has() y marcará Limited
  }
});

