const { contextMenus } = chrome;
const local_version = "HakaPath_v1.1";
const maxHistDefault = '10';
const windowsName = "HakaPath";
var hakastateId = '0';
var firstOpen = 0;
const DEFAULT_LOCALE = 'es';
const SUPPORTED_LOCALES = ['es', 'en'];

const localeMessageCache = new Map();

// -----------------------------------------------------------------------------
// Estado centralizado del elemento capturado por pestaña
// -----------------------------------------------------------------------------
const CAPTURE_KEY_PREFIX = 'hakapath:capture:';
const captureStore = chrome.storage.session ?? chrome.storage.local;
const capturedElements = new Map();

async function loadLocaleMessages(locale) {
  const normalized = SUPPORTED_LOCALES.includes(locale) ? locale : DEFAULT_LOCALE;
  if (localeMessageCache.has(normalized)) {
    return localeMessageCache.get(normalized);
  }

  const url = chrome.runtime.getURL(`_locales/${normalized}/messages.json`);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`No se pudieron cargar los mensajes para el locale ${normalized}`);
  }

  const data = await response.json();
  localeMessageCache.set(normalized, data);
  return data;
}

async function resolveI18nMessage(key, locale = DEFAULT_LOCALE) {
  const normalized = SUPPORTED_LOCALES.includes(locale) ? locale : DEFAULT_LOCALE;
  const bundle = await loadLocaleMessages(normalized);
  if (bundle?.[key]?.message) {
    return bundle[key].message;
  }
  if (normalized !== DEFAULT_LOCALE) {
    const fallback = await loadLocaleMessages(DEFAULT_LOCALE);
    if (fallback?.[key]?.message) {
      return fallback[key].message;
    }
  }
  return '';
}

function getStoredLocale() {
  return new Promise((resolve) => {
    chrome.storage.local.get('lengSelect', (data) => {
      resolve(data?.lengSelect || DEFAULT_LOCALE);
    });
  });
}

function captureKey(tabId) {
  return `${CAPTURE_KEY_PREFIX}${tabId}`;
}

function storageHelpers(store) {
  return {
    async get(key) {
      return new Promise((resolve) => {
        store.get(key, (result) => {
          resolve(result?.[key]);
        });
      });
    },
    async set(key, value) {
      return new Promise((resolve, reject) => {
        store.set({ [key]: value }, () => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else {
            resolve();
          }
        });
      });
    },
    async remove(key) {
      return new Promise((resolve) => {
        store.remove(key, () => {
          resolve();
        });
      });
    }
  };
}

const captureStorage = storageHelpers(captureStore);

async function fetchLegacyCaptureFromStorage() {
  return new Promise((resolve) => {
    try {
      chrome.storage.local.get(["elementoWeb", "elementoWebPadre", "dom_tem", "urlxpath"], (result) => {
        if (chrome.runtime.lastError) {
          resolve(null);
          return;
        }

        if (!result || (!result.elementoWeb && !result.elementoWebPadre)) {
          resolve(null);
          return;
        }

        resolve({
          elementoWeb: result.elementoWeb,
          elementoWebPadre: result.elementoWebPadre,
          domSnapshot: result.dom_tem || "",
          sourceUrl: result.urlxpath || "",
        });
      });
    } catch (_error) {
      resolve(null);
    }
  });
}

async function hydrateLegacyCapture(tabId) {
  const legacy = await fetchLegacyCaptureFromStorage();
  if (!legacy) {
    return null;
  }

  const payload = {
    elementoWeb: normalizeCapturedValue(legacy.elementoWeb, {}),
    elementoWebPadre: normalizeCapturedValue(legacy.elementoWebPadre, {}),
    domSnapshot: legacy.domSnapshot || "",
    sourceUrl: legacy.sourceUrl || "",
    capturedAt: Date.now(),
  };

  if (Object.keys(payload.elementoWeb || {}).length === 0) {
    return null;
  }

  await setCapturedContext(tabId, payload);

  try {
    chrome.storage.local.remove(["elementoWeb", "elementoWebPadre", "dom_tem"]);
  } catch (_error) {
    // Ignorar errores de limpieza
  }

  return payload;
}

async function loadCapturedContext(tabId) {
  if (typeof tabId !== 'number') return null;
  const captured = await getCapturedContext(tabId);
  if (captured && captured.elementoWeb) {
    return captured;
  }
  return hydrateLegacyCapture(tabId);
}

function sendMessageToTab(tabId, message) {
  if (typeof tabId !== 'number') return;
  try {
    chrome.tabs.sendMessage(tabId, message, () => {
      if (chrome.runtime.lastError) {
        console.debug('No se pudo enviar mensaje al tab', tabId, chrome.runtime.lastError.message);
      }
    });
  } catch (error) {
    console.debug('Error al enviar mensaje al tab', tabId, error);
  }
}

async function setCapturedContext(tabId, payload) {
  if (typeof tabId !== 'number' || !payload || typeof payload !== 'object') return;
  capturedElements.set(tabId, payload);
  try {
    await captureStorage.set(captureKey(tabId), payload);
  } catch (error) {
    console.error('No se pudo persistir el contexto capturado:', error);
  }
}

async function getCapturedContext(tabId) {
  if (typeof tabId !== 'number') return null;
  if (capturedElements.has(tabId)) {
    return capturedElements.get(tabId);
  }
  try {
    const stored = await captureStorage.get(captureKey(tabId));
    if (stored) {
      capturedElements.set(tabId, stored);
    }
    return stored || null;
  } catch (error) {
    console.error('No se pudo leer el contexto capturado:', error);
    return null;
  }
}

async function clearCapturedContext(tabId) {
  if (typeof tabId !== 'number') return;
  capturedElements.delete(tabId);
  try {
    await captureStorage.remove(captureKey(tabId));
  } catch (error) {
    console.warn('No se pudo limpiar el contexto capturado:', error);
  }
}

function normalizeCapturedValue(value, fallback = {}) {
  if (!value) return fallback;
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch (_err) {
      return fallback;
    }
  }
  if (typeof value === 'object') {
    return value;
  }
  return fallback;
}

chrome.tabs.onRemoved.addListener((tabId) => {
  clearCapturedContext(tabId);
});

// -----------------------------------------------------------------------------
// Context menu
// -----------------------------------------------------------------------------
chrome.contextMenus.removeAll(function () {
  chrome.contextMenus.create({
    id: local_version,
    title: "Obtener HakaPath",
    contexts: ["all"]
  });
});

// -----------------------------------------------------------------------------
// Click del context menu: preparar estado y abrir ventana del popup
// -----------------------------------------------------------------------------
chrome.contextMenus.onClicked.addListener(function (_info, tab) {
  // pestaña de origen donde el usuario hizo click
  const sourceTabId = tab?.id || null;

  // cierra ventanas previas de HakaPath si existen
  chrome.windows.getAll({ populate: true }, function (windows) {
    for (let i = 0; i < windows.length; i++) {
      const win = windows[i];
      if (win.tabs && win.tabs[0] && win.tabs[0].title === windowsName) {
        chrome.windows.remove(win.id, function () { console.log('Ventana cerrada'); });
      }
    }
  });

  obtenerOConfigurarHakastate();
  obtenerOConfigurarFirstOpen();
  obtenerOConfigurarLenguaje();
  obtenerOConfigurarMaxHis();
  createNewWindow(sourceTabId);
  obtenerOConfigurarPOM();
});

// -----------------------------------------------------------------------------
// Storage helpers
// -----------------------------------------------------------------------------
function obtenerOConfigurarPOM(targetTabId) {
  try {
    chrome.storage.local.get("POM", function (result) {
      if (!("POM" in result)) {
        chrome.storage.local.set({ 'POM': '' });
      } else if (targetTabId) {
        // si necesitas pintar el textarea del popup, puedes enviarle el valor
        chrome.tabs.sendMessage(targetTabId, { action: "setPOM", value: result.POM });
      }
    });
  } catch (error) {
    console.error('Error al leer o configurar el valor del POM:', error);
  }
}

function obtenerOConfigurarLenguaje() {
  return new Promise((resolve, _reject) => {
    chrome.storage.local.get("lenguajeSelect", (result) => {
      if (!("lenguajeSelect" in result)) {
        chrome.storage.local.set({ 'lenguajeSelect': 'Python' }, () => { resolve('Python'); });
      } else {
        resolve(result.lenguajeSelect);
      }
    });
  });
}

function obtenerOConfigurarMaxHis() {
  try {
    chrome.storage.local.get("maxHistoricSelect", function (result) {
      if (!("maxHistoricSelect" in result)) {
        chrome.storage.local.set({ 'maxHistoricSelect': maxHistDefault });
      }
    });
  } catch (error) {
    console.error('Error al leer o configurar el valor del máx de registros:', error);
  }
}

function obtenerOConfigurarHakastate() {
  try {
    chrome.storage.local.get("hakastate", function (result) {
      if (!("hakastate" in result)) {
        chrome.storage.local.set({ 'hakastate': '0' }, function () { });
      } else {
        hakastateId = result.hakastate;
      }
    });
  } catch (error) {
    console.error('Error al leer o configurar el valor del hakastate:', error);
  }
}

function obtenerOConfigurarFirstOpen() {
  try {
    chrome.storage.local.get("firstOpen", function (result) {
      if (!("firstOpen" in result)) {
        chrome.storage.local.set({ 'firstOpen': 1 }, function () {
          console.log("Se ha seteado firstOpen: 1");
        });
      } else {
        firstOpen = 1;
        console.log("El estado es de firstopen ya configurado: " + firstOpen);
      }
    });
  } catch (error) {
    console.error('Error al leer o configurar el valor del firstOpen:', error);
  }
}

// -----------------------------------------------------------------------------
// Crear ventana del popup centrada y lanzar flujo de generación
// -----------------------------------------------------------------------------
function createNewWindow(sourceTabId) {
  const width = 800;
  const height = 530;

  chrome.windows.getCurrent({}, function (currentWindow) {
    const currentWidth = currentWindow.width;
    const currentHeight = currentWindow.height;
    const left = Math.round((currentWidth - width) / 2) + currentWindow.left;
    const top = Math.round((currentHeight - height) / 2) + currentWindow.top;

    chrome.windows.create({
      url: chrome.runtime.getURL("background.html"),
      type: "popup",
      width, height, left, top,
      focused: false,
    }, function (createdWin) {
      const targetWinId = createdWin.id;
      const initialTabId = createdWin.tabs && createdWin.tabs[0] ? createdWin.tabs[0].id : null;

      // enfoca la ventana cuando su tab esté listo
      const handler = (updatedTabId, changeInfo) => {
        if (initialTabId && updatedTabId === initialTabId && changeInfo.status === "complete") {
          chrome.tabs.onUpdated.removeListener(handler);
          chrome.windows.update(targetWinId, { focused: true });
          // Lógica de generación
          creaXpath(createdWin, sourceTabId, initialTabId);
        }
      };
      chrome.tabs.onUpdated.addListener(handler);

      // Fallback por si createdWin.tabs no viene poblado inmediatamente
      if (!initialTabId) {
        chrome.tabs.query({ windowId: targetWinId, active: true }, (tabs) => {
          const fallbackTab = tabs && tabs[0] ? tabs[0] : null;
          if (fallbackTab) {
            // ya está cargado, enfoca y continúa
            chrome.windows.update(targetWinId, { focused: true });
            creaXpath(createdWin, sourceTabId, fallbackTab.id);
            chrome.tabs.onUpdated.removeListener(handler);
          }
        });
      }
    });
  });
}

// -----------------------------------------------------------------------------
// Flujo de generación de localizadores (XPaths o CSS)
// -----------------------------------------------------------------------------
async function creaXpath(createdWin, sourceTabId, targetTabId) {
  try {
    if (!targetTabId) return;

    if (!sourceTabId) {
      console.warn('No hay sourceTabId; no se puede generar el elemento capturado');
      return;
    }
    const captured = await loadCapturedContext(sourceTabId);
    if (!captured || !captured.elementoWeb) {
      sendMessageToTab(targetTabId, { action: "errorWebelement" });
      return;
    }

    const elementRaw = captured?.elementoWeb;
    const elementParentRaw = captured?.elementoWebPadre;

    let elementWeb = normalizeCapturedValue(elementRaw, {});
    let elementWebPadre = normalizeCapturedValue(elementParentRaw, {});
    let xpath1 = "";
    let xpath2 = "";
    let xpath3 = "";
    let xpath4 = "";

    try {
      if (!elementWeb || Object.keys(elementWeb).length === 0) {
        throw new Error('Elemento web vacío');
      }

      let i = 0;
      for (const key in elementWeb) {
        if (Object.prototype.hasOwnProperty.call(elementWeb, key) && elementWeb[key]?.length > 0) {
          let identificador = "@" + key + "=";
          let aux = "";
          if (key === "texto") { identificador = "text()[contains(.,"; aux = ")]"; }

          if (i === 0) {
            xpath1 = "//" + elementWeb.tipo + "[" + identificador + "'" + elementWeb[key] + "'" + aux + "]";
            if (elementWebPadre?.tipo && elementWebPadre.tipo.length > 0) {
              xpath2 = "//" + elementWebPadre.tipo + "//child::" + elementWeb.tipo + "[" + identificador + "'" + elementWeb[key] + "'" + aux + "]";
            } else {
              xpath2 = "//*[" + identificador + "'" + elementWeb[key] + "'" + aux + "]";
            }
            i++;
          } else if (i > 0 && !identificador.includes('@tipo')) {
            xpath3 = "//" + elementWeb.tipo + "[" + identificador + "'" + elementWeb[key] + "'" + aux + "]";
            if (elementWebPadre?.tipo && elementWebPadre.tipo.length > 0) {
              xpath4 = "//" + elementWebPadre.tipo + "//child::" + elementWeb.tipo + "[" + identificador + "'" + elementWeb[key] + "'" + aux + "]";
            } else {
              xpath4 = "//*[" + identificador + "'" + elementWeb[key] + "'" + aux + "]";
            }
            break;
          }
        }
      }
    } catch (error) {
      console.info('No fue posible construir los selectores base:', error);
      sendMessageToTab(targetTabId, { action: "errorWebelement" });
      return;
    }

    // Inicialización UI popup (idioma, estado, first open)
    sendMessageToTab(targetTabId, { action: "setIdioma" });
    sendMessageToTab(targetTabId, { action: "setHakaState", value: hakastateId });
    sendMessageToTab(targetTabId, { action: "firstOpen", value: firstOpen });

    const capturePayload = {
      domSnapshot: captured.domSnapshot || "",
      sourceUrl: captured.sourceUrl || "",
      tabId: sourceTabId,
      capturedAt: captured.capturedAt || Date.now(),
    };
    sendMessageToTab(targetTabId, { action: "setCaptureContext", payload: capturePayload });

    // Modo CSS ON/OFF
    const { cssMode } = await chrome.storage.sync.get({ cssMode: false });
    if (cssMode) {
      const cssCandidates = buildCssCandidates(elementWeb, elementWebPadre || {});
      const c1 = cssCandidates[0];
      const c2 = cssCandidates[1];
      const c3 = cssCandidates[2];
      const c4 = cssCandidates[3];

      xpath1 = "css=" + c1;
      xpath2 = "css=" + c2;
      xpath3 = "css=" + c3;
      xpath4 = "css=" + c4;

      chrome.runtime.sendMessage({
        type: "HakaPath.cssCandidates",
        payload: {
          c1: "css=" + c1,
          c2: "css=" + c2,
          c3: "css=" + c3,
          c4: "css=" + c4,
          cssMode: true
        }
      });
    } else {
      chrome.runtime.sendMessage({
        type: "HakaPath.cssCandidates",
        payload: { cssMode: false }
      });
    }

    sendMessageToTab(targetTabId, { action: "setXpathValue1", value: xpath1 });
    sendMessageToTab(targetTabId, { action: "setXpathValue2", value: xpath2 });
    sendMessageToTab(targetTabId, { action: "setXpathValue3", value: xpath3 });
    sendMessageToTab(targetTabId, { action: "setXpathValue4", value: xpath4 });
    sendMessageToTab(targetTabId, { action: "setHistorico" });
  } catch (error) {
    console.info('Error al crear el xpath:', error);
  }
}

// -----------------------------------------------------------------------------
// Mensajes desde content_script para guardar/eliminar en storage
// -----------------------------------------------------------------------------
chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
  if (message.action === "HakaPath.captureElement") {
    const tabId = sender?.tab?.id ?? message.tabId;
    if (typeof tabId !== 'number') {
      sendResponse({ success: false, error: 'TAB_ID_MISSING' });
      return true;
    }

    const payload = {
      elementoWeb: normalizeCapturedValue(message.payload?.elementoWeb),
      elementoWebPadre: normalizeCapturedValue(message.payload?.elementoWebPadre),
      domSnapshot: message.payload?.domSnapshot || "",
      sourceUrl: message.payload?.sourceUrl || "",
      capturedAt: message.payload?.capturedAt || Date.now(),
    };

    if (!payload.elementoWeb || Object.keys(payload.elementoWeb).length === 0) {
      sendResponse({ success: false, error: 'CAPTURE_EMPTY' });
      return true;
    }

    setCapturedContext(tabId, payload)
      .then(() => {
        sendResponse({ success: true });
      })
      .catch((error) => {
        console.error('No se pudo guardar el contexto capturado:', error);
        sendResponse({ success: false, error: error.message });
      });
    return true;
  }

  if (message.action === "HakaPath.getCapturedElement") {
    const requestedTabId = typeof message.tabId === 'number' ? message.tabId : sender?.tab?.id;
    if (typeof requestedTabId !== 'number') {
      sendResponse({ success: false, error: 'TAB_ID_MISSING' });
      return true;
    }

    getCapturedContext(requestedTabId)
      .then((payload) => {
        sendResponse({ success: true, payload: payload || null });
      })
      .catch((error) => {
        sendResponse({ success: false, error: error.message });
      });
    return true;
  }

  if (message.action === "guardarDatos") {
    // Compatibilidad retro: utiliza el flujo centralizado pero acepta el formato anterior.
    const tabId = sender?.tab?.id ?? message.tabId;
    const raw = message.datos?.elementoWeb;
    if (typeof tabId !== 'number' || !raw) {
      sendResponse({ success: false, error: 'INVALID_DATA' });
      return true;
    }

    const legacy = normalizeCapturedValue(raw, {});
    const payload = {
      elementoWeb: normalizeCapturedValue(legacy?.elementoWeb, legacy),
      elementoWebPadre: normalizeCapturedValue(legacy?.elementoWebPadre, {}),
      domSnapshot: legacy.domSnapshot || "",
      sourceUrl: legacy.sourceUrl || "",
      capturedAt: Date.now(),
    };

    if (!payload.elementoWeb || Object.keys(payload.elementoWeb).length === 0) {
      sendResponse({ success: false, error: 'LEGACY_EMPTY' });
      return true;
    }

    setCapturedContext(tabId, payload)
      .then(() => sendResponse({ success: true }))
      .catch((error) => {
        console.error('No se pudo guardar el contexto legacy:', error);
        sendResponse({ success: false, error: error.message });
      });
    return true;
  }

  if (message.action === "eliminarDatos") {
    const tabId = sender?.tab?.id ?? message.tabId;
    clearCapturedContext(tabId);
    sendResponse({ message: "Datos eliminados" });
    return true;
  }
});

// -----------------------------------------------------------------------------
// Utilidades CSS para generar selectores (usadas por buildCssCandidates)
// -----------------------------------------------------------------------------
function getTextLenguaje(key) {
  return getStoredLocale()
    .then((locale) => resolveI18nMessage(key, locale))
    .then((text) => {
      if (text) {
        return text;
      }
      throw new Error('Texto no encontrado para la clave proporcionada');
    });
}

function cssEscapeLocal(str) {
  return String(str)
    .replace(/[\0-\x1F\x7F]/g, "\uFFFD")
    .replace(/([ !"#$%&'()*+,./:;<=>?@[\]^`{|}~])/g, "\\$1");
}

function escId(s) { return s ? "#" + cssEscapeLocal(s) : ""; }
function escCls(s) {
  if (!s) return "";
  return s.trim().split(/\s+/).slice(0, 2).map(c => "." + cssEscapeLocal(c)).join("");
}

function attrsSel(obj) {
  const pick = ["name", "type", "data-testid", "data-qa", "aria-label", "placeholder", "title", "alt", "role", "for"];
  for (const k of pick) {
    if (obj[k] && String(obj[k]).trim()) {
      const v = String(obj[k]).replace(/"/g, '\\"');
      return `[${k}="${v}"]`;
    }
  }
  return "";
}
function tagSel(obj) { return (obj?.tipo || "*").toLowerCase(); }

function buildCssBase(el) {
  if (!el) return "*";
  if (el.id) return escId(el.id);
  const tag = tagSel(el);
  const cls = escCls(el.class);
  const attr = attrsSel(el);
  return tag + cls + (attr || "");
}

// Generador de candidatos CSS (4 slots)
function buildCssCandidates(el, parent) {
  const a  = buildCssBase(el);
  const pId = parent?.id ? escId(parent.id) : "";
  const p  = pId || (parent ? (tagSel(parent) + escCls(parent.class)) : "");

  const childOfType = (() => {
    if (a.startsWith("#")) return a;
    if (!/\[|\.|#/.test(a)) return a + ":nth-of-type(1)";
    return a;
  })();

  const c1 = a;                               // base
  const c2 = p ? `${p} > ${a}` : a;           // padre > hijo
  const c3 = p ? `${p} ${childOfType}` : childOfType; // Chrome-OK (sin :has)
  const c4 = p ? `${p}:has(> ${a}) > ${a}` : a;       // :has() (Limited)

  return [c1, c2, c3, c4];
}
