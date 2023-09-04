
const { contextMenus } = chrome;
const local_version = "HakaPath_v1.1";

//primero verifica si existe el menu contextual, si existe lo destruye y lo crea. Así evita errorer de id duplicados
chrome.contextMenus.removeAll(function () {
    chrome.contextMenus.create({
        id: local_version,
        title: "Obtener HakaPath",
        contexts: ["all"]
    });
});


chrome.contextMenus.onClicked.addListener(function (info, tab) 
{
    chrome.windows.getAll({ populate: true }, function (windows) 
    {
        for (let i = 0; i < windows.length; i++) {
            const window = windows[i];
            if (window.tabs && window.tabs[0] && window.tabs[0].title === 'HakaPath V1.1') {
                chrome.windows.remove(window.id, function () {
                    console.log('Ventana cerrada');
                });
            }
        }

        createNewWindow();
        obtenerOConfigurarLenguaje();
        obtenerOConfigurarFile();
        obtenerOConfigurarMaxHis();
    });

    function createNewWindow() 
    {
        chrome.windows.create({
            url: chrome.runtime.getURL("background.html"),
            type: "popup",
            width: 850,
            height: 420,
            focused: true,
        }, function (window) {
            creaXpath(window);
        });

    }


    async function obtenerOConfigurarLenguaje() 
    {
        try {
            const result = await new Promise((resolve) => {
                chrome.storage.local.get("lenguajeSelect", (result) => {
                    resolve(result);
                });
            });
            if (!("lenguajeSelect" in result)) 
            {
                await new Promise((resolve) => {
                    chrome.storage.local.set({ 'lenguajeSelect': 'Python' }, () => {
                        resolve();
                    });
                });
            }
        } catch (error) {
            console.error('Error al leer o configurar el valor:', error);
        }
    }

    async function obtenerOConfigurarFile() 
    {
        try {
            const result = await new Promise((resolve) => {
                chrome.storage.local.get("fileSelect", (result) => {
                    resolve(result);
                });
            });
            if (!("fileSelect" in result)) 
            {
                await new Promise((resolve) => {
                    chrome.storage.local.set({ 'fileSelect': 'Txt' }, () => {
                        resolve();
                    });
                });
            } 
        } catch (error) {
            console.error('Error al leer o configurar el valor del archivo:', error);
        }
    }

    async function obtenerOConfigurarMaxHis() 
    {
        try {
            const result = await new Promise((resolve) => {
                chrome.storage.local.get("maxHistoricSelect", (result) => {
                    resolve(result);
                });
            });
            if (!("maxHistoricSelect" in result)) 
            {
                await new Promise((resolve) => {
                    chrome.storage.local.set({ 'maxHistoricSelect': '10' }, () => {
                        resolve();
                    });
                });
            } 
        } catch (error) {
            console.error('Error al leer o configurar el valor del máx de registros:', error);
        }
    }



});

function creaXpath(window) {
    
    const tabId = window.tabs[0].id; 
    chrome.tabs.onUpdated.addListener(function (tabId, changeInfo) 
    {
        if (tabId === tabId && changeInfo.status === 'complete') 
        {
            let respuestaRecibida = "";
            chrome.runtime.sendMessage({ action: "getReturnValue" }, function (response) 
            {
                respuestaRecibida = response;
                console.log(respuestaRecibida.elementWeb)

                var xpath1 = "";
                var xpath2 = "";
                var xpath3 = "";
                var xpath4 = "";
                var elementWeb = JSON.parse(respuestaRecibida.elementoWeb);
                var elementWebPadre = JSON.parse(respuestaRecibida.elementoWebPadre);

                for (var key in elementWeb) {

                    if (elementWeb[key]?.length > 0) //verifica que el elemento no sea null, undefined y sea su largo sea mayor a 0
                    {
                        identificador = "@" + key + "="; //identificadores para elementos comunes, ej @id=
                        aux = "";
                        if (key === "texto") //si se llega a la key texto cambia el identificador para utilizar contains...
                        {
                            identificador = "contains(text(),";
                            aux = ")"
                        }
                        xpath1 = "//*[" + identificador + "'" + elementWeb[key] + "'" + aux + "]";
                        xpath2 = "//" + elementWeb.tipo + "[" + identificador + "'" + elementWeb[key] + "'" + aux + "]";

                        if (elementWebPadre.tipo && elementWebPadre.tipo.length > 0) {
                            xpath3 = "//" + elementWeb.tipo + "[" + identificador + "'" + elementWeb[key] + "'" + aux + "]//parent::" + elementWebPadre.tipo;
                            xpath4 = "//"+elementWebPadre.tipo+"//child::" + elementWeb.tipo + "[" + identificador + "'" + elementWeb[key] + "'" + aux + "]";
                        } 
                        break;

                    }
                }

                chrome.tabs.sendMessage(tabId, { action: "setXpathValue1", value: xpath1 });
                chrome.tabs.sendMessage(tabId, { action: "setXpathValue2", value: xpath2 });
                chrome.tabs.sendMessage(tabId, { action: "setXpathValue3", value: xpath3 });
                chrome.tabs.sendMessage(tabId, { action: "setXpathValue4", value: xpath4 });

                chrome.tabs.sendMessage(tabId, { action: "setHistorico" });

            });


        }
    });
    return;
}

chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
    if (message.action === "guardarDatos") {
        // Guardar datos en chrome.storage
        chrome.storage.local.set(message.datos, function () {
            if (chrome.runtime.lastError) {
                console.error(chrome.runtime.lastError);
                sendResponse({ success: false, error: chrome.runtime.lastError });
            } else {
                sendResponse({ success: true });
            }
        });
        return true;
    } else if (message.action === "eliminarDatos") {
        chrome.storage.local.remove("elementoWeb", function () {
            sendResponse({ message: "Datos eliminados" });
        });
        return true;
    }
});


