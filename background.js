
const { contextMenus } = chrome;
const local_version = "HakaPath_v1.1";
const maxHistDefault = '10';
const windowsName = "HakaPath V1.1"

//primero verifica si existe el menu contextual, si existe lo destruye y lo crea. Así evita errorer de id duplicados
chrome.contextMenus.removeAll(function () {
    chrome.contextMenus.create({
        id: local_version,
        title: "Obtener HakaPath",
        contexts: ["all"]
    });
});

/*
    Listener que crea la ventana del hakapath al hacer click en el context menu.
    Verifica si ya existe una ventana abierta, si lo hay, la cierra y la vuelve a abrir. Esto
    para poder utilizar el DOM HTML del TAB del elemento donde se hizo click.
    Obtiene o crea el registro de configuraciones para el lenguaje, el tipo de archivo y el máx historico.
    Este registro el local en Chrome (APPDATA/LOCAL/CHROME... en windows)
*/ 
chrome.contextMenus.onClicked.addListener(function (info, tab) 
{
    chrome.windows.getAll({ populate: true }, function (windows) 
    {
        for (let i = 0; i < windows.length; i++) {
            const window = windows[i];
            if (window.tabs && window.tabs[0] && window.tabs[0].title === windowsName) {
                chrome.windows.remove(window.id, function () {console.log('Ventana cerrada');});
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
            height: 460,
            focused: true,
        }, function (window) {
            creaXpath(window);
        });
    }

    //crea u obtiene la configuración del lenguaje para los Webelements    
    async function obtenerOConfigurarLenguaje() 
    {
        try {
            const result = await new Promise((resolve) => {
                chrome.storage.local.get("lenguajeSelect", (result) => {resolve(result);});
            });
            if (!("lenguajeSelect" in result)) 
            {
                await new Promise((resolve) => {
                    chrome.storage.local.set({ 'lenguajeSelect': 'Python' }, () => {resolve();});
                });
            }
        } catch (error) {
            console.error('Error al leer o configurar el valor:', error);
        }
    }

    //crea u obtiene la configuración del tipo de archivo para la descarga del historial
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
                    chrome.storage.local.set({ 'fileSelect': 'Txt' }, () => {resolve();});
                });
            } 
        } catch (error) {
            console.error('Error al leer o configurar el valor del archivo:', error);
        }
    }

    //crea u obtiene la configuración para el maximo de registros para el historial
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
                    chrome.storage.local.set({ 'maxHistoricSelect': maxHistDefault }, () => {resolve();});
                });
            } 
        } catch (error) {
            console.error('Error al leer o configurar el valor del máx de registros:', error);
        }
    }


});



/* 
Función que contiene la lógica para crear los xpaths
Para evitar errores con creación de nuevas vistas del complemento se utiliza tabs.onUpdate
*/
function creaXpath(window) 
{  
    try{  
        const tabId = window.tabs[0].id; 
        chrome.tabs.onUpdated.addListener(function (tabId, changeInfo) 
        {
            if (tabId === tabId && changeInfo.status === 'complete') 
            {
                let respuestaRecibida = "";
                chrome.runtime.sendMessage({ action: "getElementoWeb" }, function (response) //envia un mensaje al content_script para obtener el elemento web alamacenado en el click
                {
                    var xpath1 = "";
                    var xpath2 = "";
                    var xpath3 = "";
                    var xpath4 = "";
                    var elementWeb = JSON.parse(response.elementoWeb);
                    var elementWebPadre = JSON.parse(response.elementoWebPadre);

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
                                xpath3 = "//"+elementWebPadre.tipo+"//child::" + elementWeb.tipo + "[" + identificador + "'" + elementWeb[key] + "'" + aux + "]";
                                xpath4 = "//" + elementWeb.tipo + "[" + identificador + "'" + elementWeb[key] + "'" + aux + "]//parent::" + elementWebPadre.tipo;
                            } 
                            break;

                        }
                    }
                    //envia los mensajes al content_script para setear en los inputs los xpaths construidos
                    chrome.tabs.sendMessage(tabId, { action: "setXpathValue1", value: xpath1 });
                    chrome.tabs.sendMessage(tabId, { action: "setXpathValue2", value: xpath2 });
                    chrome.tabs.sendMessage(tabId, { action: "setXpathValue3", value: xpath3 });
                    chrome.tabs.sendMessage(tabId, { action: "setXpathValue4", value: xpath4 });
                    //envia el mensaje al context_script para setear el historico actualizado en el text area
                    chrome.tabs.sendMessage(tabId, { action: "setHistorico" });

                });
                
                chrome.runtime.sendMessage({ action: "setIdioma"}, function (response){
                    console.log("Idioma Ok"); 
                    
                    // return true;  // uncomment this line to fix error
                });
            }
        });
        return;
    }catch (error){
        console.error('Error al crear el xpath:', error);
    }    
}

/*
Recibe mensajes desde el content_script para guardar y eliminar datos en el local storage
 (al cual solo se tiene acceso en el contexto de este background) 
*/
chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) 
{
    if (message.action === "guardarDatos") {
        // Guardar datos en chrome.storage
        try{
            chrome.storage.local.set(message.datos, function () {
                if (chrome.runtime.lastError) {
                    sendResponse({ success: false, error: chrome.runtime.lastError });
                } else {
                    sendResponse({ success: true });
                }
            });
            //return true;
        }catch(error)
        {
            console.error('Error al guardar los datos en el storage:', error);
        }
        
    } else if (message.action === "eliminarDatos") {
        try{
            chrome.storage.local.remove("elementoWeb", function () {
                sendResponse({ message: "Datos eliminados" });
            });
            //return true;
        }catch(error){
            console.error('Error al eliminar datos preexistentes:', error);
        }
        
    }
});


