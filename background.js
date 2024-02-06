const { contextMenus } = chrome;
const local_version = "HakaPath_v1.1";
const maxHistDefault = '10';
const windowsName = "HakaPath"
var hakastateId = '0';
var firstOpen = 0;
const urlLenguaje = chrome.runtime.getURL('LENG//translations.json');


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
  
    chrome.windows.getAll({ populate: true }, function (windows) {
      for (let i = 0; i < windows.length; i++) {
        const window = windows[i];
        if (window.tabs && window.tabs[0] && window.tabs[0].title === windowsName) {
          chrome.windows.remove(window.id, function () { console.log('Ventana cerrada'); });
        }
      }
    });
    
    obtenerOConfigurarHakastate();
    obtenerOConfigurarFirstOpen();
    obtenerOConfigurarLenguaje();
    obtenerOConfigurarFile();
    obtenerOConfigurarMaxHis();
    createNewWindow();
  
  
  

});

/**
 * Consulta si la variable del lenguaje existe, en caso contrario la crea con Python por defecto
 */
function obtenerOConfigurarLenguaje() {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get("lenguajeSelect", (result) => {
      if (!("lenguajeSelect" in result)) {
        chrome.storage.local.set({ 'lenguajeSelect': 'Python' }, () => { resolve('Python'); });
      } else {
        resolve(result.lenguajeSelect);
      }
    });
  });
}

/**
 * Consulta si la variable del tipo de archivo existe, en caso contrario la crea con TXT por defecto
 */
function obtenerOConfigurarFile() {
  try {
    const result = chrome.storage.local.get("fileSelect", function (result) {
      if (!("fileSelect" in result)) {
        chrome.storage.local.set({ 'fileSelect': 'Txt' });
      }
    });
  } catch (error) {
    console.error('Error al leer o configurar el valor del archivo:', error);
  }
}

/**
 * Consulta si la variable con el max del historico existe, en caso contrario la crea con 10 registros por defecto
 */
function obtenerOConfigurarMaxHis() {
  try {
    const result = chrome.storage.local.get("maxHistoricSelect", function (result) {
      if (!("maxHistoricSelect" in result)) {
        chrome.storage.local.set({ 'maxHistoricSelect': maxHistDefault });
      }
    });
  } catch (error) {
    console.error('Error al leer o configurar el valor del máx de registros:', error);
  }
}

/**
 * Consulta si la variable HAKASTATE que registra el estado de la instalacion (basica o pro), en caso de no existir la crea como 0 (no regitrado)
 */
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

/**
 * Consulta si la variable firsopen existe, esta se utiliza para mostrar el modal explicativo. si no existe la deja en 1.
 */
function obtenerOConfigurarFirstOpen() {
  try {
    chrome.storage.local.get("firstOpen", function (result) {
      if (!("firstOpen" in result)) {
        chrome.storage.local.set({ 'firstOpen': 1 }, function () {
          console.log("Se ha seteado firstOpen: " + 1);
        });
      } else {
        firstOpen = 1;
        console.log("El estado es de firstopen ya configurado: " + firstOpen);
      }
    });
  } catch (error) {
    console.error('Error al leer o configurar el valor del hakastate:', error);
  }
}

/**
 * Crea la nueva ventana del Hakapath centrada segun la pantalla del usuario
 */
function createNewWindow() 
{
  const width = 800;
  const height = 460;

  // Obtener información sobre la ventana actual
  chrome.windows.getCurrent({}, function (currentWindow) {
    const currentWidth = currentWindow.width;
    const currentHeight = currentWindow.height;

    // Calcular la posición para que la ventana aparezca en el centro
    const left = Math.round((currentWidth - width) / 2) + currentWindow.left;
    const top = Math.round((currentHeight - height) / 2) + currentWindow.top;

    // Crear la ventana en la posición calculada
    chrome.windows.create({
      url: chrome.runtime.getURL("background.html"),
      type: "popup",
      width: width,
      height: height,
      left: left,
      top: top,
      focused: false,
    }, function (window) {
      creaXpath(window);
      // Mostrar la ventana solo cuando está completamente cargada
      chrome.tabs.onUpdated.addListener(function (tabId, changeInfo, tab) {
        if (tab.windowId === window.id && changeInfo.status === 'complete') {
          chrome.windows.update(window.id, { focused: true });
        }
      });
    });
  });
}

/* 
Función que contiene la lógica para crear los xpaths
Para evitar errores con creación de nuevas vistas del complemento se utiliza tabs.onUpdate
*/
function creaXpath(window) {
  try {
    const tabId = window.tabs[0].id;
    chrome.tabs.onUpdated.addListener(function (tabId, changeInfo) {
      if (tabId === tabId && changeInfo.status === 'complete') {
        let respuestaRecibida = "";
        chrome.runtime.sendMessage({ action: "getElementoWeb" }, function (response) //envia un mensaje al content_script para obtener el elemento web alamacenado en el click
        {
          var xpath1 = "";
          var xpath2 = "";
          var xpath3 = "";
          var xpath4 = "";
          var elementWeb = null;
          var elementWebPadre = null;
          try{
            elementWeb = JSON.parse(response.elementoWeb);
            elementWebPadre = JSON.parse(response.elementoWebPadre);
          }catch(error)
          {
            console.info(error);
            chrome.tabs.sendMessage(tabId, { action: "errorWebelement" });
          }
          

          let i = 0;
          for (var key in elementWeb) 
          {

            if (elementWeb[key]?.length > 0) //verifica que el elemento no sea null, undefined y sea su largo sea mayor a 0
            {
              identificador = "@" + key + "="; //identificadores para elementos comunes, ej @id=
              aux = "";
              if (key === "texto") //si se llega a la key texto cambia el identificador para utilizar contains...
              {
                identificador = "text()[contains(.,";
                aux = ")]"
              }
              //estrategia de busqueda de texto //*[text()[contains(.,'ABC')]]
              if(i===0)
              {
                  xpath1 = "//" + elementWeb.tipo + "[" + identificador + "'" + elementWeb[key] + "'" + aux + "]";

                  if (elementWebPadre.tipo && elementWebPadre.tipo.length > 0) {
                    xpath2 = "//" + elementWebPadre.tipo + "//child::" + elementWeb.tipo + "[" + identificador + "'" + elementWeb[key] + "'" + aux + "]";
                  }else{
                    xpath2 = "//*[" + identificador + "'" + elementWeb[key] + "'" + aux + "]";
                  }
                  i = i + 1;
              }else if(i>0 && !identificador.includes('@tipo')){
                  xpath3 = "//" + elementWeb.tipo + "[" + identificador + "'" + elementWeb[key] + "'" + aux + "]";
                  if (elementWebPadre.tipo && elementWebPadre.tipo.length > 0) {
                    xpath4 = "//" + elementWebPadre.tipo + "//child::" + elementWeb.tipo + "[" + identificador + "'" + elementWeb[key] + "'" + aux + "]";
                  }else{
                    xpath4 = "//*[" + identificador + "'" + elementWeb[key] + "'" + aux + "]";
                  }
                  break;
              }

            }
          }

          chrome.tabs.sendMessage(tabId, { action: "setIdioma" }, function (response) {});
          chrome.tabs.sendMessage(tabId, { action: "setHakaState", value: hakastateId });
          chrome.tabs.sendMessage(tabId, { action: "firstOpen", value: firstOpen });
          chrome.tabs.sendMessage(tabId, { action: "setXpathValue1", value: xpath1 });
          chrome.tabs.sendMessage(tabId, { action: "setXpathValue2", value: xpath2 });
          chrome.tabs.sendMessage(tabId, { action: "setXpathValue3", value: xpath3 });
          chrome.tabs.sendMessage(tabId, { action: "setXpathValue4", value: xpath4 });
          chrome.tabs.sendMessage(tabId, { action: "setHistorico"});

        });
      }
    });
    return;
  } catch (error) {
    console.info('Error al crear el xpath:', error);
  }
}

/*
Recibe mensajes desde el content_script para guardar y eliminar datos en el local storage
 (al cual solo se tiene acceso en el contexto de este background) 
*/
chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
  if (message.action === "guardarDatos") {
    // Guardar datos en chrome.storage
    try {
      chrome.storage.local.set(message.datos, function () {
        if (chrome.runtime.lastError) {
          sendResponse({ success: false, error: chrome.runtime.lastError });
        } else {
          sendResponse({ success: true });
        }
      });
      //return true;
    } catch (error) {
      console.error('Error al guardar los datos en el storage:', error);
    }

  } else if (message.action === "eliminarDatos") {
    try {
      chrome.storage.local.remove("elementoWeb", function () {
        sendResponse({ message: "Datos eliminados" });
      });
      //return true;
    } catch (error) {
      sendResponse(2);
      console.error('Error al eliminar datos preexistentes:', error);
    }

  }
});

function getTextLenguaje(key) 
{
    return new Promise((resolve, reject) => {
        fetch(urlLenguaje)
            .then(response => {
                if (!response.ok) {
                    console.info("error al leer el translations");
                }
                return response.json();
            })
            .then(data => {
                const text = data[idiomaSelect][key];  // Accede al valor usando la clave pasada como argumento
                if (text) {
                    resolve(text);
                } else {
                    reject(new Error('Texto no encontrado para la clave proporcionada'));
                }
            })
            .catch(error => reject(error));
    });
}





