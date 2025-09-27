const { contextMenus } = chrome;
const local_version = "HakaPath_v1.1";
const maxHistDefault = '10';
const windowsName = "HakaPath";
var hakastateId = '0';
var firstOpen = 0;
const urlLenguaje = chrome.runtime.getURL('LENG//translations.json');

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
  const height = 460;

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

    // SOLICITA el elemento al content_script de la pestaña de origen
    if (!sourceTabId) {
      console.warn('No hay sourceTabId; no se puede solicitar elementoWeb');
      return;
    }

    chrome.tabs.sendMessage(sourceTabId, { action: "getElementoWeb" }, async function (response) {
      let xpath1 = "", xpath2 = "", xpath3 = "", xpath4 = "";
      let elementWeb = null, elementWebPadre = null;

      try {
        // La respuesta puede venir como objeto {elementoWeb, elementoWebPadre} con strings JSON,
        // o (legacy) como string con el JSON de elemento(s).
        let res = response;
        if (typeof res === "string") {
          try { res = JSON.parse(res); } catch { /* ignore */ }
        }
        if (res && typeof res === "object") {
          if (typeof res.elementoWeb === "string") {
            elementWeb = JSON.parse(res.elementoWeb);
          } else {
            elementWeb = res.elementoWeb;
          }
          if (typeof res.elementoWebPadre === "string") {
            elementWebPadre = JSON.parse(res.elementoWebPadre);
          } else {
            elementWebPadre = res.elementoWebPadre || {};
          }
        } else {
          // Compat vieja: directamente JSON strings
          elementWeb = JSON.parse(response.elementoWeb);
          elementWebPadre = JSON.parse(response.elementoWebPadre);
        }
      } catch (error) {
        console.info(error);
        chrome.tabs.sendMessage(targetTabId, { action: "errorWebelement" }); // notifica en popup
        return;
      }

      // Construcción XPaths por defecto
      let i = 0;
      for (const key in elementWeb) {
        if (elementWeb[key]?.length > 0) {
          let identificador = "@" + key + "=";
          let aux = "";
          if (key === "texto") { identificador = "text()[contains(.,", aux = ")]"; }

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

      // Inicialización UI popup (idioma, estado, first open)
      chrome.tabs.sendMessage(targetTabId, { action: "setIdioma" }, function () { });
      chrome.tabs.sendMessage(targetTabId, { action: "setHakaState", value: hakastateId });
      chrome.tabs.sendMessage(targetTabId, { action: "firstOpen", value: firstOpen });

      // Modo CSS ON/OFF
      const { cssMode } = await chrome.storage.sync.get({ cssMode: false });
      if (cssMode) {
        const cssCandidates = buildCssCandidates(elementWeb, elementWebPadre || {});
        const c1 = cssCandidates[0];
        const c2 = cssCandidates[1];
        const c3 = cssCandidates[2]; // Chrome-OK
        const c4 = cssCandidates[3]; // :has() -> Limited

        xpath1 = "css=" + c1;
        xpath2 = "css=" + c2;
        xpath3 = "css=" + c3;
        xpath4 = "css=" + c4;

        // Notificar al popup (UI) para que pinte badges y valores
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
        // Reset de UI a modo XPath
        chrome.runtime.sendMessage({
          type: "HakaPath.cssCandidates",
          payload: { cssMode: false }
        });
      }

      // Escribir valores en los inputs del popup (lo recibe el script del popup)
      chrome.tabs.sendMessage(targetTabId, { action: "setXpathValue1", value: xpath1 });
      chrome.tabs.sendMessage(targetTabId, { action: "setXpathValue2", value: xpath2 });
      chrome.tabs.sendMessage(targetTabId, { action: "setXpathValue3", value: xpath3 });
      chrome.tabs.sendMessage(targetTabId, { action: "setXpathValue4", value: xpath4 });
      chrome.tabs.sendMessage(targetTabId, { action: "setHistorico" });
    });
  } catch (error) {
    console.info('Error al crear el xpath:', error);
  }
}

// -----------------------------------------------------------------------------
// Mensajes desde content_script para guardar/eliminar en storage
// -----------------------------------------------------------------------------
chrome.runtime.onMessage.addListener(function (message, _sender, sendResponse) {
  if (message.action === "guardarDatos") {
    try {
      chrome.storage.local.set(message.datos, function () {
        if (chrome.runtime.lastError) {
          sendResponse({ success: false, error: chrome.runtime.lastError });
        } else {
          sendResponse({ success: true });
        }
      });
      return true; // mantener el canal abierto para la respuesta async
    } catch (error) {
      console.error('Error al guardar los datos en el storage:', error);
    }

  } else if (message.action === "eliminarDatos") {
    try {
      chrome.storage.local.remove("elementoWeb", function () {
        sendResponse({ message: "Datos eliminados" });
      });
      return true; // mantener el canal abierto para la respuesta async
    } catch (error) {
      sendResponse(2);
      console.error('Error al eliminar datos preexistentes:', error);
    }
  }
});

// -----------------------------------------------------------------------------
// Utilidades CSS para generar selectores (usadas por buildCssCandidates)
// -----------------------------------------------------------------------------
function getTextLenguaje(key) {
  return new Promise((resolve, reject) => {
    fetch(urlLenguaje)
      .then(response => {
        if (!response.ok) {
          console.info("error al leer el translations");
        }
        return response.json();
      })
      .then(data => {
        const text = data[typeof idiomaSelect !== "undefined" ? idiomaSelect : "es"]?.[key];
        if (text) {
          resolve(text);
        } else {
          reject(new Error('Texto no encontrado para la clave proporcionada'));
        }
      })
      .catch(error => reject(error));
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
