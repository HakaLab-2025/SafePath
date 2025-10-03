// baseline-hook.js
import { onLocatorSet } from "./baseline-client.js";

const VARIANTS = [
  { slot: 1, type: 'xpath', inputId: 'xpath1' },
  { slot: 1, type: 'css', inputId: 'css1' },
  { slot: 2, type: 'xpath', inputId: 'xpath2' },
  { slot: 2, type: 'css', inputId: 'css2' },
  { slot: 3, type: 'xpath', inputId: 'xpath3' },
  { slot: 3, type: 'css', inputId: 'css3' },
  { slot: 4, type: 'xpath', inputId: 'xpath4' },
  { slot: 4, type: 'css', inputId: 'css4' },
];

function resolveCanonicalFromInput(input) {
  if (!input) return '';
  if (input.dataset?.mode === 'locked') return '';
  const raw = (input.dataset?.locatorRaw || '').trim();
  if (raw) return raw;
  return (input.value || '').trim();
}

document.addEventListener("DOMContentLoaded", () => {
  const lastVals = {};

  const bindVariant = (variant) => {
    const input = document.getElementById(variant.inputId);
    if (!input) {
      lastVals[variant.inputId] = '';
      return { slot: variant.slot, tick: () => {} };
    }

    const ticker = async () => {
      const canonical = resolveCanonicalFromInput(input);
      if (canonical === lastVals[variant.inputId]) return;
      lastVals[variant.inputId] = canonical;
      await onLocatorSet({ slotIndex: variant.slot, locator: canonical, variant: variant.type });
    };

    ticker();
    return { slot: variant.slot, tick: ticker };
  };

  const tickRefs = VARIANTS.map(bindVariant);
  setInterval(() => { tickRefs.forEach(ref => ref?.tick && ref.tick()); }, 500);

  [1, 2, 3, 4].forEach((slot) => {
    [
      document.getElementById(`btnCantRes${slot}`),
      document.getElementById(`btnCantCss${slot}`)
    ].forEach((counter) => {
      if (!counter) return;
      counter.addEventListener('click', () => {
        tickRefs
          .filter(ref => ref?.slot === slot)
          .forEach(ref => ref?.tick && ref.tick());
      });
    });
  });
});

// opcional: para pintar el POM al abrir
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === "setPOM") {
    const ta = document.getElementById('textoArea_POM');
    if (ta) ta.value = msg.value || "";
  }
});
