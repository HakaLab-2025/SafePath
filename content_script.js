import { activarPOM, add_to_pm } from "./create_pom.js";

const historicoXpath = "historicoXpath";
const maxHistoricSelect = "maxHistoricSelect";
const lenguajeSelect = "lenguajeSelect";
var idiomaSelect = "es";
const xpaths = ['btnxp1', 'btnxp2', 'btnxp3', 'btnxp4'];
const cssCopies = ['btncp1', 'btncp2', 'btncp3', 'btncp4'];
const webE = ['btnwb1', 'btnwb2', 'btnwb3', 'btnwb4'];
const xpathsInp = ['xpath1', 'xpath2', 'xpath3', 'xpath4'];
const cssInp = ['css1', 'css2', 'css3', 'css4'];
const canonicalLocatorBySlot = {
    1: { xpath: '', css: '' },
    2: { xpath: '', css: '' },
    3: { xpath: '', css: '' },
    4: { xpath: '', css: '' }
};
const locatorModeBySlot = {
    1: { xpath: 'locator', css: 'locator' },
    2: { xpath: 'locator', css: 'locator' },
    3: { xpath: 'locator', css: 'locator' },
    4: { xpath: 'locator', css: 'locator' }
};
const DEFAULT_POM_LANGUAGE = 'Python';
const DEFAULT_MAX_HIST = '10';

function slotIndexFromId(actionOrId) {
    const match = /([0-9])$/.exec(actionOrId || '');
    return match ? parseInt(match[1], 10) : NaN;
}

function ensureSlotEntry(slot) {
    if (!canonicalLocatorBySlot[slot]) {
        canonicalLocatorBySlot[slot] = { xpath: '', css: '' };
    }
    if (!locatorModeBySlot[slot]) {
        locatorModeBySlot[slot] = { xpath: 'locator', css: 'locator' };
    }
}

function setCanonicalLocator(slot, type, value) {
    if (Number.isNaN(slot)) return;
    ensureSlotEntry(slot);
    canonicalLocatorBySlot[slot][type] = typeof value === 'string' ? value : '';
}

function getCanonicalLocator(slot, type) {
    if (Number.isNaN(slot)) return '';
    ensureSlotEntry(slot);
    return canonicalLocatorBySlot[slot][type] || '';
}

function markLocatorMode(slot, element, type, mode) {
    ensureSlotEntry(slot);
    locatorModeBySlot[slot][type] = mode;
    if (element) {
        element.dataset.mode = mode;
    }
}
const hakamsg = "Creado en (Created in) www.hakalab.com\n##   ##  #######  ##   ##  #######  ##       #######  #######\n##   ##       ##  ##  ##        ##  ##            ##       ##\n#######  #######  #####    #######  ##       #######  ######\n##   ##  ##   ##  ##  ##   ##   ##  ##   ##  ##   ##  ##   ##\n##   ##  ##   ##  ##   ##  ##   ##  #######  ##   ##  #######\n";
const DEFAULT_LOCALE = 'es';
const SUPPORTED_LOCALES = ['es', 'en'];
const localeMessageCache = {};
const isExtensionPage = window.location.protocol === 'chrome-extension:';
let currentDomSnapshot = '';
let currentCaptureContext = {
    domSnapshot: '',
    sourceUrl: '',
    tabId: null,
    capturedAt: null,
};

async function loadLocaleMessages(locale) {
    const normalized = SUPPORTED_LOCALES.includes(locale) ? locale : DEFAULT_LOCALE;
    if (localeMessageCache[normalized]) {
        return localeMessageCache[normalized];
    }

    const url = chrome.runtime.getURL(`_locales/${normalized}/messages.json`);
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`No se pudieron cargar los mensajes para el locale ${normalized}`);
    }

    const data = await response.json();
    localeMessageCache[normalized] = data;
    return data;
}

async function resolveI18nMessage(key, locale = idiomaSelect) {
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

/* 
Listener que Controla los mensajes recibidos desde el background.js
Setea los Xpaths generados en los inputs
Obtiene el elementoWeb guardado al hacer click con el derecho del mouse en el front   
Setea el numero de coincidencias de un xpath en el dom
*/
chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {


    let valoresRecuperados; // Definir antes del condicional

    const locatorActionMap = {
        "setXpathValue1": { slot: 1, type: 'xpath', inputId: 'xpath1', counterId: 'btnCantRes1' },
        "setXpathValue2": { slot: 2, type: 'xpath', inputId: 'xpath2', counterId: 'btnCantRes2' },
        "setXpathValue3": { slot: 3, type: 'xpath', inputId: 'xpath3', counterId: 'btnCantRes3' },
        "setXpathValue4": { slot: 4, type: 'xpath', inputId: 'xpath4', counterId: 'btnCantRes4' },
        "setCssValue1": { slot: 1, type: 'css', inputId: 'css1', counterId: 'btnCantCss1' },
        "setCssValue2": { slot: 2, type: 'css', inputId: 'css2', counterId: 'btnCantCss2' },
        "setCssValue3": { slot: 3, type: 'css', inputId: 'css3', counterId: 'btnCantCss3' },
        "setCssValue4": { slot: 4, type: 'css', inputId: 'css4', counterId: 'btnCantCss4' }
    };

    if (Object.hasOwn(locatorActionMap, message.action)) {
        try {
            const config = locatorActionMap[message.action];
            const { slot, type, inputId, counterId } = config;
            const element = document.getElementById(inputId);
            if (element) {
                const rawLocator = typeof message.value === 'string' ? message.value : '';

                const actualizarBadge = (valorParaContar) => {
                    const counter = document.getElementById(counterId);
                    if (!valorParaContar) {
                        if (counter) counter.innerHTML = '';
                        return;
                    }

                    const dom = currentDomSnapshot;
                    const numero = dom ? buscarCoincidenciasGeneric(dom, valorParaContar) : 0;
                    let color = "success";
                    if (numero > 1) {
                        color = "danger";
                    } else if (numero === 0) {
                        color = "info";
                        if (type === 'xpath' && element.value && !element.value.includes('(sugerido para mejora)')) {
                            element.value = element.value + " (sugerido para mejora)";
                        }
                    }

                    if (counter) {
                        counter.innerHTML = '<span class="badge bg-' + color + '">' + numero + '</span>';
                    }
                };
                setCanonicalLocator(slot, type, rawLocator);
                element.dataset.locatorRaw = rawLocator;
                markLocatorMode(slot, element, type, 'locator');
                element.value = rawLocator;

                if (type === 'xpath' && slot === 1 && rawLocator) {
                    agregarAlHistorialXpath(rawLocator + "").catch(() => { /* extensión recargada */ });
                }

                actualizarBadge(rawLocator);

                if (type === 'xpath') {
                    const pomSwitch = document.getElementById('pom_switch');
                    const pomArea = document.getElementById('textoArea_POM');
                    if (pomSwitch) pomSwitch.disabled = false;
                    if (pomArea) pomArea.disabled = true;
                }
            }
            sendResponse(2);
        } catch (error) {
            sendResponse(1);
            console.info('Error al procesar el locator recibido', error);
        }
    } else if (message.action === "setCaptureContext") {
        currentDomSnapshot = message?.payload?.domSnapshot || '';
        currentCaptureContext = {
            domSnapshot: currentDomSnapshot,
            sourceUrl: message?.payload?.sourceUrl || '',
            tabId: typeof message?.payload?.tabId === 'number' ? message.payload.tabId : null,
            capturedAt: message?.payload?.capturedAt || null,
        };
        sendResponse(1);
        return true;
    } else if (message.action === "setHistorico") {
        try {
            const textarea = document.getElementById('textoArea');
            if (!textarea) {
                sendResponse(2);
                return true;
            }

            chrome.storage.local.get([historicoXpath], function (result) {
                const historicoXpathz = result.historicoXpath;
                let textoA = "";
                if (historicoXpathz && historicoXpathz.length > 0) {
                    for (let i = historicoXpathz.length - 1; i >= 0; i--) {
                        textoA = textoA + historicoXpathz[i] + "";
                    }
                }
                textarea.value = textoA;
                sendResponse(valoresRecuperados);
            });
            textarea.disabled = true;
            return true;
        } catch (error) {
            sendResponse(2);
        }
    } else if (message.action === "setIdioma") {
        try {
            obtenerOConfigurarLeng((idioma) => {
                idiomaSelect = idioma;
                cambiarIdioma(idioma);
            });
            sendResponse(1);
            return true;
        } catch (error) {
            console.info('Error en el lenguaje', error);
        }
    }
    else if (message.action === 'firstOpen') {
        if (message.value == 0) {
            Promise.all([
                getTextLeng('alert_setup_title'),
                getTextLeng('alert_setup_body')
            ]).then(([title, message]) => {
                Swal.fire(title || '', message || '', 'info');
            });
            sendResponse(1);
            return true;
        }
    }
    else if (message.action === 'errorWebelement') {
        Promise.all([
            getTextLeng('alert_pin_title'),
            getTextLeng('alert_pin_body')
        ]).then(([title, message]) => {
            Swal.fire(title || '', message || '', 'error');
        });
        sendResponse(1);
        return true;
    }
});



/****************************************  Funciones para el historico ****************************************/

/*
Formatea el histórico para dejarlo como un listado dentro del archivo local de Chrome
*/
function formatearTextoParaGuardado(texto) {
    texto = texto.trim().replace(/(\r\n|\n|\r)/gm, "");
    texto += "\n";
    return texto;
}


/*
Retorna el total configurado para el máximo histórico, si no lo encuenta setea en el valor por defecto -> 10
*/
async function obtenerConfigHist() {
    try {
        const result = await new Promise((resolve) => {
            chrome.storage.local.get(maxHistoricSelect, (result) => { resolve(result); });
        });

        if ((maxHistoricSelect in result)) {
            return result.maxHistoricSelect;
        } else {
            return DEFAULT_MAX_HIST;
        }
    } catch (error) {
        console.info('Error al leer el valor del máximo histórico:', error);
    }
}


/*
Añade un registro al archivo local de Chrome, permite añadir un máximo de 10 registros.
*/
async function agregarAlHistorialXpath(nuevoValor) {
    try {
        // Si la extensión se recargó o el popup se cerró, evita usar chrome.*
        if (!chrome.runtime?.id) return;

        const maxHist = await obtenerConfigHist().catch(() => DEFAULT_MAX_HIST);

        await new Promise((resolve) => {
            try {
                chrome.storage.local.get(historicoXpath, function (result) {
                    // ⬇️ usar siempre un array normalizado
                    const historialXpath = normalizeHistoricoValue(result.historicoXpath);
                    const texto = formatearTextoParaGuardado(nuevoValor);
                    historialXpath.push(texto);

                    const limite = parseInt(maxHist || DEFAULT_MAX_HIST, 10);
                    if (historialXpath.length > limite) {
                        historialXpath.splice(0, historialXpath.length - limite);
                    }

                    try {
                        chrome.storage.local.set({ historicoXpath }, function () {
                            resolve();
                        });
                    } catch (_e) {
                        resolve();
                    }
                });
            } catch (_e) {
                resolve();
            }
        });

    } catch (_e) {
        // suprime el "Uncaught (in promise) Extension context invalidated"
    }
}



/****************************************  FIN Funciones para el historico ****************************************/


/****************************************  Funciones para Capturar el elemento WEB ****************************************/

/*
Controla el evento derecho del mouse el cual selecciona el elemento clieado, 
primero verifica y elimina cualquier información previa de un elemento web anteriormente guardado en el local.
*/
document.addEventListener('mousedown', async function (event) {
    if (isExtensionPage) {
        return;
    }

    const os = (navigator.userAgentData?.platform || navigator.platform || '').toLowerCase();
    const isWindowsOrLinux = os.includes('win') || os.includes('linux');
    const isMac = os.includes('mac');
    const isRightButton = event.button === 2;
    const shouldCapture = (isWindowsOrLinux && isRightButton) || (isMac && (isRightButton || event.button === 0 || event.button === 1));

    if (!shouldCapture) {
        return;
    }

    try {
        const capture = cargarDat(event);
        if (!capture) {
            return;
        }

        const payload = {
            elementoWeb: capture.elementoWeb,
            elementoWebPadre: capture.elementoWebPadre,
            domSnapshot: document.documentElement.outerHTML,
            sourceUrl: window.location.href,
            capturedAt: Date.now(),
        };

        await registrarElemento(payload);
    } catch (error) {
        if (error !== 'CAPTURE_EMPTY' && error !== 'LEGACY_EMPTY') {
            console.info('No se pudo registrar el elemento capturado:', error);
        }
    }
});



/*
Retorna el objeto con los json que contienen la informacion del elemento web seleccionado con el click, 
tambien se añade la información del nodo padre (parentNode).
*/
function cargarDat(event) {
    const elementoWeb = event?.target;
    if (!(elementoWeb instanceof Element)) {
        return null;
    }

    const elementInfo = {
        texto: '',
        id: elementoWeb.id || '',
        title: elementoWeb.title || '',
        name: elementoWeb.name || '',
        for: elementoWeb.getAttribute?.('for') || '',
        alt: elementoWeb.alt || '',
        url: elementoWeb.getAttribute?.('href') || elementoWeb.url || '',
        role: elementoWeb.getAttribute?.('role') || elementoWeb.role || '',
        class: elementoWeb.className || '',
        tipo: (elementoWeb.tagName || '').toLowerCase()
    };

    try {
        elementInfo.texto = (elementoWeb.textContent || '').trim();
    } catch (error) {
        elementInfo.texto = '';
    }

    const elementoWebPadre = elementoWeb.parentNode instanceof Element ? elementoWeb.parentNode : null;
    const elementParentInfo = elementoWebPadre ? {
        id: elementoWebPadre.id || '',
        name: elementoWebPadre.name || '',
        title: elementoWebPadre.title || '',
        for: elementoWebPadre.getAttribute?.('for') || '',
        texto: '',
        role: elementoWebPadre.getAttribute?.('role') || elementoWebPadre.role || '',
        tipo: (elementoWebPadre.tagName || '').toLowerCase()
    } : {};

    if (elementParentInfo.tipo) {
        try {
            elementParentInfo.texto = (elementoWebPadre.textContent || '').trim();
        } catch (error) {
            elementParentInfo.texto = '';
        }
    }

    return {
        elementoWeb: elementInfo,
        elementoWebPadre: elementParentInfo
    };
}


async function registrarElemento(payload) {
    return new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({ action: "HakaPath.captureElement", payload }, function (response) {
            if (chrome.runtime.lastError) {
                reject('Error al guardar los datos del elemento web: ' + chrome.runtime.lastError.message);
                return;
            }
            if (response?.success) {
                resolve('Datos guardados correctamente');
            } else {
                reject(response?.error || 'No se pudo guardar el contexto capturado');
            }
        });
    });
}

/****************************************  FIN Funciones para  Capturar el elemento WEB y almacenarlo ****************************************/



/****************************************  Funciones complementarias ****************************************/

/**
 * Activa lo necesario al finalizar la carga de contenido en el DOM, eventos clicks
 */
document.addEventListener("DOMContentLoaded", function () {
    for (let i = 0; i < xpathsInp.length; i++) {
        const slot = i + 1;
        const btnXp = document.getElementById(xpaths[i]);
        const btnCss = document.getElementById(cssCopies[i]);
        const btnWb = document.getElementById(webE[i]);
        const xpathInput = document.getElementById(xpathsInp[i]);
        const cssInput = document.getElementById(cssInp[i]);

        if (btnXp) btnXp.addEventListener("click", function () { copiarAlPortapapeles(xpathsInp[i], 'xpath'); });
        if (btnCss) btnCss.addEventListener("click", function () { copiarAlPortapapeles(cssInp[i], 'css'); });
        if (btnWb) btnWb.addEventListener("click", function () { toWebElement(slot); });

        if (xpathInput) {
            xpathInput.dataset.mode = 'locator';
        }
        if (cssInput) {
            cssInput.dataset.mode = 'locator';
        }
    }

    activarPOM();

    const elDownloadHis = document.getElementById('downloadHis');
    const elEraseHis = document.getElementById('eraseHis');
    const elBtnHaka = document.getElementById('btnHaka');
    const elBtnHakaConf = document.getElementById('btnHakaConf');
    const elSaveConfig = document.getElementById('saveconfig');
    const elPomSwitch = document.getElementById('pom_switch');
    const elSelLenguajeWE = document.getElementById('selLenguajeWE');
    const elMaxHist = document.getElementById('maxHist');

    if (elDownloadHis) elDownloadHis.addEventListener("click", function () { downloadHistorico(); });
    if (elEraseHis) elEraseHis.addEventListener("click", function () { deleteHistorico(); });
    if (elBtnHaka) elBtnHaka.addEventListener("click", function () { mensajeHaka(); });
    if (elBtnHakaConf) elBtnHakaConf.addEventListener("click", function () { obtenerConfiguraciones(); });
    if (elSaveConfig) elSaveConfig.addEventListener("click", function () { saveConfiguraciones(); });
    if (elPomSwitch) elPomSwitch.addEventListener("change", function () { activarPOM(); });

    if (elSelLenguajeWE) {
        elSelLenguajeWE.value = DEFAULT_POM_LANGUAGE;
        elSelLenguajeWE.disabled = true;
    }

    if (elMaxHist) {
        elMaxHist.value = DEFAULT_MAX_HIST;
        elMaxHist.disabled = true;
    }

    try {
        chrome.storage.local.get("POM", function (result) {
            if (("POM" in result)) {
                const ta = document.getElementById('textoArea_POM');
                if (ta) ta.value = result.POM;
            }
        });
    } catch (error) {
        console.error('Error al leer POM:', error);
    }
});


/**
 * Copia de los xpath al portapapeles
 */
async function copiarAlPortapapeles(inputId, type = 'xpath') {
    const element = document.getElementById(inputId);
    if (!element) return;

    const slot = slotIndexFromId(inputId);
    const texto = element.value;
    const canonical = getCanonicalLocator(slot, type);

    navigator.clipboard.writeText(texto).then(function () {
        getTextLeng('msn_hakapath_copy').then(text => {
            Swal.fire(text, '', 'success');
            if (canonical) {
                add_to_pm(canonical);
            }
        });

    }).catch(function (err) {
        console.info("Error al copiar al portapapeles: ", err);
    });

}

/**
 * Lógica para pasar de xpath a webElement según el lenguaje configurado. 
 * Si el cliente presiona nuevamente el botón de conversion, el input muestra nuevamente el xpath.
 */
function toWebElement(slot) {
    if (Number.isNaN(slot)) return;

    const prescriptMapXPath = {
        "Python": inner => `driver.find_element_by_xpath("${inner}")`,
        "Javascript": inner => `driver.findElement(By.xpath("${inner}"))`,
        "Java": inner => `driver.findElement(By.xpath("${inner}"))`,
        "C#": inner => `driver.FindElement(By.XPath("${inner}"))`
    };
    const prescriptMapCSS = {
        "Python": inner => `driver.find_element_by_css_selector("${inner}")`,
        "Javascript": inner => `driver.findElement(By.cssSelector("${inner}"))`,
        "Java": inner => `driver.findElement(By.cssSelector("${inner}"))`,
        "C#": inner => `driver.FindElement(By.CssSelector("${inner}"))`
    };

    const variants = [
        { type: 'xpath', inputId: `xpath${slot}`, isCss: false },
        { type: 'css', inputId: `css${slot}`, isCss: true }
    ];

    const elements = variants.map(v => {
        const el = document.getElementById(v.inputId);
        return { ...v, element: el };
    });

    const shouldRevert = elements.every(({ element, type }) => {
        if (!element) return true;
        const mode = locatorModeBySlot[slot]?.[type] || element.dataset.mode || 'locator';
        return mode === 'webelement';
    });

    if (shouldRevert) {
        elements.forEach(({ element, type }) => {
            if (!element) return;
            const canonical = getCanonicalLocator(slot, type);
            const fallback = element.dataset.locatorRaw || element.value || '';
            const value = canonical || fallback;
            element.value = value;
            markLocatorMode(slot, element, type, 'locator');
        });
        return;
    }

    chrome.storage.local.get(lenguajeSelect, function (result) {
        const lang = result?.lenguajeSelect || "";

        elements.forEach(({ element, type, isCss }) => {
            if (!element) return;

            let canonical = getCanonicalLocator(slot, type);
            const fallback = element.dataset.locatorRaw || element.value || '';
            if (!canonical && fallback) {
                setCanonicalLocator(slot, type, fallback);
                canonical = fallback;
            }

            if (!canonical) {
                markLocatorMode(slot, element, type, 'locator');
                return;
            }

            const inner = isCss ? canonical.replace(/^css=/, '') : canonical;
            const prescriptFactory = isCss ? prescriptMapCSS[lang] : prescriptMapXPath[lang];
            if (typeof prescriptFactory !== 'function') {
                return;
            }

            try {
                const snippet = prescriptFactory(inner);
                if (snippet) {
                    element.value = snippet;
                    markLocatorMode(slot, element, type, 'webelement');
                }
            } catch (error) {
                console.info('Error al convertir a WebElement:', error);
            }
        });
    });
}


/**
 * Elimina el historico almacenado localmente
 */
async function deleteHistorico() {
    const activate = document.getElementById('pom_switch');
    const usePom = !activate || activate.checked;
    if (usePom) {
        const [title, text, confirmText, cancelText] = await Promise.all([
            getTextLeng('pom_clear_title'),
            getTextLeng('pom_clear_message'),
            getTextLeng('action_confirm'),
            getTextLeng('action_cancel')
        ]).catch(() => [null, null, null, null]);

        Swal.fire({
            title: title || '',
            text: text || '',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#3085d6',
            cancelButtonColor: '#d33',
            confirmButtonText: confirmText || 'OK',
            cancelButtonText: cancelText || 'Cancel'
        }).then((result) => {
            if (result.isConfirmed) {
                try {
                    chrome.storage.local.set({ "POM": '' }, function () {
                        document.getElementById('textoArea_POM').value = '';
                    });
                } catch (error) {
                    console.info('Error intentar eliminar el historico:', error);
                }

            }
        })
    } else {
        const [title, text, confirmText, cancelText] = await Promise.all([
            getTextLeng('msn_delete_hist_title'),
            getTextLeng('msn_delete_hist_preg'),
            getTextLeng('msn_delete_hist_acept'),
            getTextLeng('action_cancel')
        ]).catch(() => [null, null, null, null]);

        Swal.fire({
            title: title || '',
            text: text || '',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#3085d6',
            cancelButtonColor: '#d33',
            confirmButtonText: confirmText || 'OK',
            cancelButtonText: cancelText || 'Cancel'
        }).then((result) => {
            if (result.isConfirmed) {
                try {
                    chrome.storage.local.set({ historicoXpath: [] }, function () {
                        document.getElementById('textoArea').value = '';
                    });
                } catch (error) {
                    console.info('Error intentar eliminar el historico:', error);
                }
            }
        })
    }
}



/**
 * Obtiene el tipo de archivo para descargar, si no encuentra el tipo o la config, 
 * se utilizará Txt por defecto en caso de no encontrar la conf o en caso de error
 * @returns 
 */
async function obtenerConfigFile() {
    try {
        const result = await new Promise((resolve) => {
            chrome.storage.local.get("fileSelect", (data) => { resolve(data); });
        });

        if (("fileSelect" in result)) {
            return result.fileSelect;
        }

        const legacy = await new Promise((resolve) => {
            chrome.storage.local.get("lenguajeSelect", (data) => { resolve(data); });
        });

        if (("lenguajeSelect" in legacy)) {
            return legacy.lenguajeSelect;
        }
    } catch (error) {
        console.info('Error al leer el tipo de archivo de configuración:', error);
    }

    return "Txt";
}


/**
 * Descarga el archivo en caso en el formato seleccionado en la configuración.
 * Por defecto siempre intentará descargalo como TXT en caso de errores.
 */
async function downloadHistorico() {
    const typeFile = await obtenerConfigFile();
    let extensionFile = 'txt';
    let templateHeader = '';
    let templateFooter = '';

    switch (typeFile) {
        case 'Python':
            extensionFile = 'py';
            templateHeader = "from selenium.webdriver.common.by import By\n\nclass PageModel:\n\n  def __init__(self, browser):\n    self.browser = browser\n\n";
            break;
        case 'Java':
            extensionFile = 'java';
            templateHeader = "package com.hakalab.pom;\n\nimport org.openqa.selenium.By;\nimport org.openqa.selenium.WebDriver;\n\npublic class PageModel {\n\n  private final WebDriver driver;\n\n  public PageModel(WebDriver driver) {\n    this.driver = driver;\n  }\n\n";
            templateFooter = "}\n";
            break;
        case 'Javascript':
            extensionFile = 'js';
            templateHeader = "// Example class for selenium\n\nconst { By } = require('selenium-webdriver');\n\nclass PageModel {\n  constructor(driver) {\n    this.driver = driver;\n  }\n\n";
            templateFooter = "}\n\nmodule.exports = PageModel;\n";
            break;
        case 'C#':
            extensionFile = 'cs';
            templateHeader = "using OpenQA.Selenium;\n\nnamespace YourNamespace.Pages\n{\n  public class PageModel\n  {\n    private readonly IWebDriver _driver;\n\n    public PageModel(IWebDriver driver)\n    {\n      _driver = driver;\n    }\n\n";
            templateFooter = "  }\n}\n";
            break;
        default:
            extensionFile = 'txt';
    }

    const activate = document.getElementById('pom_switch');
    const usePom = !activate || activate.checked;
    let hist = '';
    if (usePom) {
        const pomContent = document.getElementById('textoArea_POM').value.replace(/\n/g, '\n\n');
        hist = templateHeader + pomContent + templateFooter;
    } else {
        hist = document.getElementById('textoArea').value;
    }


    hist = hist + "\n" + hakamsg
    var enlace = document.createElement('a');
    enlace.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(hist);
    enlace.download = 'historicoXpaths.' + extensionFile;
    enlace.style.display = 'none';
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);

}

/**
 * Modal para el icono de mas info, dirige a la web de hakalab en una nueva TAB
 */
function mensajeHaka() {
    getTextLeng('msn_weare_haka').then(text => {
        getTextLeng('msn_visit').then(text2 => {
            getTextLeng('msn_btm').then(text3 => {
                getTextLeng('msn_faq').then(text4 => {
                    getTextLeng('msn_terms').then(text5 => {
                        getTextLeng('quienes').then(text6 => {
                            getTextLeng('msg_developed_by').then(text7 => {
                                Swal.fire({

                                    //icon: 'info',
                                    iconHtml: '<img src="IMG/LogoMini_.jpg">',
                                    customClass: {
                                        icon: 'no-border'
                                    },
                                    html:
                                        '<p style="font-size:14px">' + text6 + '</p>' +
                                        '<p style="font-size:13px; margin:0px">' + text2 + ', ' + '<a href="https://www.hakalab.com" style="font-size:12px" id="enlaceHakalab" target="_blank">www.hakalab.com</a></p>' +
                                        '<p style="font-size:12px; margin:0px">' + text4 + '<a href="https://www.hakalab.com/productos/hakapath/FAQ" id="enlacehakaFAQ" target="_blank"> FAQ</a></p>' +
                                        '<p style="font-size:12px; margin:0px"><a href="https://www.hakalab.com/productos/hakapath/terms"  id="enlaceHakalabTerms" target="_blank">' + text5 + '</a></p>' +
                                        '<p style="font-size:12px; margin:0px">' + text7 + '</p>',
                                    showCloseButton: false,
                                    showCancelButton: false,
                                    focusConfirm: false,
                                    confirmButtonText:
                                        '<i class="fa fa-thumbs-up"></i> ' + text3,
                                });
                            });
                        });
                    });
                });
            });
        });
    })
}


/*
    Obtiene las configuraciones para setearlas en la sección correspondiente en el front
*/
async function obtenerConfiguraciones() {
    try {
        await new Promise((resolve) => {
            chrome.storage.local.set({ lenguajeSelect: DEFAULT_POM_LANGUAGE, fileSelect: DEFAULT_POM_LANGUAGE }, () => { resolve(); });
        });
        const select = document.getElementById('selLenguajeWE');
        if (select) {
            select.value = DEFAULT_POM_LANGUAGE;
        }
    } catch (error) {
        console.info('Error al leer el valor:', error);
    }

    try {
        await new Promise((resolve) => {
            chrome.storage.local.set({ maxHistoricSelect: DEFAULT_MAX_HIST }, () => { resolve(); });
        });
        const maxHistInput = document.getElementById('maxHist');
        if (maxHistInput) {
            maxHistInput.value = DEFAULT_MAX_HIST;
        }
    } catch (error) {
        console.info('Error al leer el valor del tipo de archivo:', error);
    }

    try {
        const result = await new Promise((resolve) => {
            chrome.storage.local.get('lengSelect', (data) => { resolve(data); });
        });

        if ('lengSelect' in result) {
            const sel = document.getElementById('sellenguaje');
            if (sel) sel.value = result.lengSelect;
        }
    } catch (error) {
        console.info('Error al leer el idioma configurado:', error);
    }
}

/*
Guarda la configuración seleccionada
*/
async function saveConfiguraciones() {
    const lenguaje = DEFAULT_POM_LANGUAGE;
    const maxhist = DEFAULT_MAX_HIST;
    const selectLenguaje = document.getElementById('selLenguajeWE');
    if (selectLenguaje) {
        selectLenguaje.value = DEFAULT_POM_LANGUAGE;
    }
    const maxHistInput = document.getElementById('maxHist');
    if (maxHistInput) {
        maxHistInput.value = DEFAULT_MAX_HIST;
    }
    const localeElement = document.getElementById('sellenguaje');
    let selectedLocale = localeElement?.value || DEFAULT_LOCALE;
    if (!SUPPORTED_LOCALES.includes(selectedLocale)) {
        selectedLocale = DEFAULT_LOCALE;
    }



    let lenguajeGuardado = await new Promise((resolve, reject) => {
        chrome.storage.local.get("lenguajeSelect", function (result) {
            resolve(result.lenguajeSelect);
        });
    });

    let pom = await new Promise((resolve, reject) => {
        chrome.storage.local.get("POM", function (result) {
            resolve(result.POM);
        });
    });


    if (lenguajeGuardado !== lenguaje && pom.length > 3) {
        const [title, message] = await Promise.all([
            getTextLeng('alert_generic_title'),
            getTextLeng('alert_language_locked')
        ]).catch(() => [null, null]);
        Swal.fire(title || 'Upss!', message || '', 'error');
        return;
    }


    if (maxhist < 1 || maxhist > 30) {
        const [title, message] = await Promise.all([
            getTextLeng('alert_generic_title'),
            getTextLeng('msn_error1')
        ]).catch(() => [null, null]);
        Swal.fire(title || 'Upss!', message || '', 'error');

        return;
    }

    await new Promise((resolve) => {
        chrome.storage.local.set({ lenguajeSelect: lenguaje }, () => { resolve(); });//guarda el lenguaje para selenium
    });

    await new Promise((resolve) => {
        chrome.storage.local.set({ maxHistoricSelect: maxhist }, () => { resolve(); });//guarda el máximo del histórico
    });

    await new Promise((resolve) => {
        chrome.storage.local.set({ fileSelect: lenguaje }, () => { resolve(); });
    });

    await new Promise((resolve) => {
        chrome.storage.local.set({ 'lengSelect': selectedLocale }, () => { resolve(); });
    });

    await cambiarIdioma(selectedLocale);

    const [successMessage, okLabel] = await Promise.all([
        getTextLeng('msn_configsave'),
        getTextLeng('action_ok')
    ]).catch(() => [null, null]);

    Swal.fire({
        text: successMessage || '',
        icon: 'success',
        showCancelButton: false,
        confirmButtonColor: '#26a8e0',
        confirmButtonText: okLabel || 'OK'
    }).then((result) => {
        if (result.isConfirmed) {
            $('#hakaconfigmodal').modal('hide');
        }
    });
}

/****************************************  FIN Funciones complementarias ****************************************/

/****************************************  Funciones para el Idioma ****************************************/


/**
 * Revisa si la conf de idioma Existe, si no, la establece por defecto en español.
 */
function obtenerOConfigurarLeng(callback) {
    chrome.storage.local.get("lengSelect", (data) => {
        const idioma = data.lengSelect || 'es';
        if (!data.lengSelect) {
            chrome.storage.local.set({ 'lengSelect': 'es' }, () => {//return true;
            });
        }
        callback(idioma);
    });
}

/**
 * Consulta cual es el idioma actual, si no lo encuntra retorna "español"
 */
function obtenerLeng(callback) {
    chrome.storage.local.get("lengSelect", (data) => {
        const idioma = data.lengSelect || 'es';
        callback(idioma);
    });
}

/**
 * Funcion que se activa si el usuario cambia el idioma de la aplicacion desde el menu de configuraciones.
 * cambia todo el front,  los valores mapeados como data-i18n y los title.
 * Finalmente, si el idioma actual de la aplicación es ingles, seteal el combobox para que aparezca como ingles.
 */
async function cambiarIdioma(idioma) {
    const normalized = SUPPORTED_LOCALES.includes(idioma) ? idioma : DEFAULT_LOCALE;
    idiomaSelect = normalized;

    try {
        const bundle = await loadLocaleMessages(normalized);
        const fallback = normalized === DEFAULT_LOCALE ? bundle : await loadLocaleMessages(DEFAULT_LOCALE);
        const resolveFromBundles = (key) => {
            if (!key) return '';
            return (bundle?.[key]?.message) || (fallback?.[key]?.message) || '';
        };

        document.querySelectorAll('[data-i18n]').forEach(element => {
            const key = element.getAttribute('data-i18n');
            const translatedText = resolveFromBundles(key);
            if (translatedText) {
                element.textContent = translatedText;
            }
        });

        document.querySelectorAll('[title]').forEach(element => {
            const key = element.dataset.i18nTitle || element.getAttribute('title');
            const translatedText = resolveFromBundles(key);
            if (translatedText) {
                element.dataset.i18nTitle = key;
                element.setAttribute('title', translatedText);
            }
        });

        document.querySelectorAll('[placeholder]').forEach(element => {
            const key = element.dataset.i18nPlaceholder || element.getAttribute('placeholder');
            const translatedText = resolveFromBundles(key);
            if (translatedText) {
                element.dataset.i18nPlaceholder = key;
                element.setAttribute('placeholder', translatedText);
            }
        });

        const sel = document.getElementById('sellenguaje');
        if (sel) {
            sel.value = normalized;
        }
    } catch (error) {
        console.error('Error al cambiar el idioma:', error);
    }
}

function getTextLeng(key) {
    return resolveI18nMessage(key, idiomaSelect).then(text => {
        if (text) {
            return text;
        }
        throw new Error(`Texto no encontrado para la clave proporcionada: ${key}`);
    });
}


function buscarCoincidenciasGeneric(htmlString, locator) {
    try {
        const temp = document.createElement('div');
        temp.innerHTML = htmlString;
        const doc = document.implementation.createHTMLDocument('');
        doc.body.appendChild(temp);

        if (/^css=/.test(locator)) {
            const css = locator.slice(4);
            return doc.querySelectorAll(css).length;
        } else {
            const res = doc.evaluate(locator, doc, null, XPathResult.UNORDERED_NODE_SNAPSHOT_TYPE, null);
            return res.snapshotLength;
        }
    } catch (e) {
        return 0;
    }
}


function normalizeHistoricoValue(value) {
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') {
        // si alguna vez se guardó como string, lo convertimos a array de líneas
        const arr = value
            .split('\n')
            .map(s => s.trim())
            .filter(Boolean)
            .map(s => (s.endsWith('\n') ? s : s + '\n'));
        return arr;
    }
    return [];
}
