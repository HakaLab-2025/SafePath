
const { contextMenus } = chrome;
const local_version = "HakaPath_v1.2";
const api_version = "HakaPath_v1.2_API";

//primero verifica si existe el menu contextual, si existe lo destruye y lo crea. Así evita errorer de id duplicados
chrome.contextMenus.removeAll(function() 
{    
    chrome.contextMenus.create({
        id: api_version,
        title: "Obtener HakaPath - API",
        contexts: ["all"]
    });
    chrome.contextMenus.create({
        id: local_version,
        title: "Obtener HakaPath - Local",
        contexts: ["all"]
    });
});
     
/*Metodo principal, desde la V.3 del manifest de chrome para extensiones*/
chrome.contextMenus.onClicked.addListener(function (info, tab) 
{
    const modalContent = '';
    //verifica que el codigo solo se ejecute al seccionar la función creada
    if (info.menuItemId === local_version) {

        chrome.scripting.executeScript(
        {
            target: { tabId: tab.id },
            function: () => {
                const getXPath = () => {

                    //las seteamos individualmente para evitar el undefined
                    var xpath1 = "";
                    var xpath2 = ""; 
                    var xpath3 = "";

                    //lee los el dato del elemento web guardado en local y el de su padre
                    var elementWebTemp = localStorage.getItem('elementoWeb');
                    var elementWeb = JSON.parse(elementWebTemp);
                    var elementWebParentTemp = localStorage.getItem('elementoWebPadre');
                    var elementWebPadre = JSON.parse(elementWebParentTemp);

                    //itera en las llaves del elemento web, las llaves pueden verse en el archivo context_scripts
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

                            //Si el elemento tiene un padre valido lo toma para un 3er xpath
                            if (elementWebPadre.tipo && elementWebPadre.tipo.length > 0) 
                            {
                                xpath3 = "//" + elementWeb.tipo + "[" + identificador + "'" + elementWeb[key] + "'" + aux + "]//parent::" + elementWebPadre.tipo;
                            } else {
                                xpath3 = "";
                            }
                            break;

                        }
                    }

                    if(xpath1.length === 0)
                    {
                        xpath1 = "No se ha encontrado nada util.";
                    }


                    //destruye el modal, si es que se intenta hacer otro "Obtener xpath" sin cerrar el primer modal abierto en el front.    
                    const existingModal = document.querySelector(".xpath_generados");
                    if (existingModal) {
                        existingModal.remove(); // Eliminar el modal existente
                    }
                    

                    //Crea el modal desde 0
                    modalContent = `
                        <div class="xpath_generados" style="position: fixed;
                        top: 40%; margin-left: 20%; display: block; width: 50%;
                        height : auto; min-width:700px; max-width:700px, overflow: hidden;
                        outline: 0; z-index: 9999; border-style: solid; border: 1px solid black; border-radius: 5px; position: fixed;
                        top: 50%;
                        left: 25%;
                        transform: translate(-50%, -50%);"
                        id="draggableModal" draggable="true">
                            <div style="background: linear-gradient(to right, rgb(48, 190, 244), white);">
                                <p style="color: black; margin-bottom: 0rem; text-align:center"> Los HakaPath Sugeridos Son:</p>

                                <div style="display: flex; align-items: center; margin-left: 10px;">
                                    <label for="xpathTextarea1" style="margin-right: 10px; color:black">Hakapath  1:</label>
                                    <textarea id="xpathTextarea1" rows="${1}" readonly style="text-align: left; width: 75%; height:auto;">${xpath1}</textarea>
                                    <button id="copyButton1" style="width: 10%; background-color: #114B00; color:white; border: 1px solid black;">Copiar</button>
                                </div>

                                <div style="display: flex; align-items: center; margin-left: 10px;">
                                    <label for="xpathTextarea2" style="margin-right: 10px; color:black">Hakapath 2:</label>
                                    <textarea id="xpathTextarea2" rows="${1}" readonly style="text-align: left; width: 75%; height:auto;">${xpath2}</textarea>
                                    <button id="copyButton2" style="width: 10%; background-color: #114B00; color:white; border: 1px solid black;">Copiar</button>
                                </div>

                                <div style="display: flex; align-items: center; margin-left: 10px;">
                                    <label for="xpathTextarea3" style="margin-right: 10px; color:black">Hakapath 3:</label>
                                    <textarea id="xpathTextarea3" rows="${1}" readonly style="text-align: left; width: 75%; height:auto;">${xpath3}</textarea>
                                    <button id="copyButton3" style="width: 10%; background-color: #114B00; color:white; border: 1px solid black;">Copiar</button>
                                </div>

                                <div style="display: flex;">
                                    <button id="closeButton" style="width: 100%; background-color: #741000; color:white; border: 1px solid black;">Cerrar</button>
                                </div>
                            </div>
                        </div>
                    `;

                    const modalElement = document.createElement("div");
                    modalElement.innerHTML = modalContent;
                    const modal = modalElement.querySelector(".xpath_generados");
                    const xpathTextarea1 = modalElement.querySelector("#xpathTextarea1");
                    const xpathTextarea2 = modalElement.querySelector("#xpathTextarea2");
                    const xpathTextarea3 = modalElement.querySelector("#xpathTextarea3");
                    const copyButton1 = modalElement.querySelector("#copyButton1");
                    const copyButton2 = modalElement.querySelector("#copyButton2");
                    const copyButton3 = modalElement.querySelector("#copyButton3");
                    const closeButton = modalElement.querySelector("#closeButton");

                    copyButton1.addEventListener("click", () => {
                        xpathTextarea1.select();
                        document.execCommand("copy");
                        copyButton1.textContent = "Ok!";
                        copyButton2.textContent = "Copiar";
                        copyButton3.textContent = "Copiar";
                    });

                    copyButton2.addEventListener("click", () => {
                        xpathTextarea2.select();
                        document.execCommand("copy");
                        copyButton2.textContent = "Ok!";
                        copyButton1.textContent = "Copiar";
                        copyButton3.textContent = "Copiar";
                    });

                    copyButton3.addEventListener("click", () => {
                        xpathTextarea3.select();
                        document.execCommand("copy");
                        copyButton3.textContent = "OK!";
                        copyButton2.textContent = "Copiar";
                        copyButton1.textContent = "Copiar";
                    });

                    //remueve el modal del DOM al presionar cerrar
                    closeButton.addEventListener("click", () => {
                        xpathTextarea1.innerHTML = "";
                        xpathTextarea2.innerHTML = "";
                        xpathTextarea3.innerHTML = "";
                        modal.style.display = "none";
                        modal.remove();
                    });

                
                    document.body.appendChild(modal);
                    
                    //funcion de arrastre para el modal -> Mejorar
                    var draggableModal = document.getElementById("draggableModal");

                    draggableModal.addEventListener("dragstart", function (event) {
                      //event.dataTransfer.setData("text/plain", ""); // Requerido para que el arrastre funcione en algunos navegadores
                    });
                    
                    draggableModal.addEventListener("dragover", function (event) {
                      event.preventDefault(); // Evita el comportamiento predeterminado de no permitir arrastrar sobre elementos
                    });
                    
                    draggableModal.addEventListener("dragend", function (event) {
                      // Actualizar la posición del modal si es necesario
                      var updatedLeft = event.clientX - event.dataTransfer.getData("text/plain");
                      var updatedTop = event.clientY - event.dataTransfer.getData("text/plain");
                      draggableModal.style.left = updatedLeft + "px";
                      draggableModal.style.top = updatedTop + "px";
                    });


                }; //fin getpath

                return getXPath();
            }
        }, (results) => 
        {
            //notifica el error en caso de existir 
            if (chrome.runtime.lastError) {
                console.error(chrome.runtime.lastError);
                return;
            }
            
        });
    }
    else
    {
        chrome.scripting.executeScript({
            target: { tabId: tab.id },
            function: () => {

                //lee los el dato del elemento web guardado en local y el de su padre
                var elementForApi = localStorage.getItem('elementAll');
                var elementForApi = localStorage.getItem('elementAllParent');

                //itera en las llaves del elemento web, las llaves pueden verse en el archivo context_scripts
                
                const url = 'https://octopus-app-gqa82.ondigitalocean.app/crearxpath'; // URL de la API
                const paramValue = elementForApi; // Valor del parámetro
                const headerValue = 'Haka.consorcio'; // Valor del encabezado   

                fetch(url, {
                    method: 'POST', // Método de solicitud (puedes usar GET, POST, PUT, DELETE, etc.)
                    headers: {
                        'Content-Type': 'application/json', // Tipo de contenido del cuerpo de la solicitud
                        'cod': headerValue // Encabezado adicional
                    },
                    body: JSON.stringify({ element: paramValue }) // Cuerpo de la solicitud (en este ejemplo, se convierte a JSON)
                })
                .then(response => response.json())
                .then(data => 
                {
                    // Manipula los datos de la respuesta aquí
                    const xpathPrincipal = data.xpath;
                    
                    //destruye el modal, si es que se intenta hacer otro "Obtener xpath" sin cerrar el primer modal abierto en el front.    
                    const existingModal = document.querySelector(".xpath_generados");
                    if (existingModal) {
                        existingModal.remove(); // Eliminar el modal existente
                    }
                    
                    //Crea el modal desde 0
                    modalContent = `
                        <div class="xpath_generados" style="position: fixed;
                        top: 40%; margin-left: 20%; display: block; width: 50%;
                        height : auto; min-width:700px; max-width:700px, overflow: hidden;
                        outline: 0; z-index: 9999; border-style: solid; border: 1px solid black; border-radius: 5px; position: fixed;
                        top: 50%;
                        left: 25%;
                        transform: translate(-50%, -50%);"
                        id="draggableModal" draggable="true">
                            <div style="background: linear-gradient(to right, rgb(48, 190, 244), white);">
                                <p style="color: black; margin-bottom: 0rem; text-align:center"> El HakaPath Sugerido por API es:</p>

                                <div style="display: flex; align-items: center; margin-left: 10px;">
                                    <label for="xpathTextarea1" style="margin-right: 10px; color:black">Hakapath  :</label>
                                    <textarea id="xpathTextarea1" rows="${2}" readonly style="text-align: left; width: 75%; height:50´x;">${xpathPrincipal}</textarea>
                                    <button id="copyButton1" style="width: 10%; background-color: #114B00; color:white; border: 1px solid black;">Copiar</button>
                                </div>
                                <div style="display: flex;">
                                    <button id="closeButton" style="width: 100%; background-color: #741000; color:white; border: 1px solid black;">Cerrar</button>
                                </div>
                            </div>
                        </div>
                    `;

                    const modalElement = document.createElement("div");
                    modalElement.innerHTML = modalContent;
                    const modal = modalElement.querySelector(".xpath_generados");
                    const xpathTextarea1 = modalElement.querySelector("#xpathTextarea1");
                    const copyButton1 = modalElement.querySelector("#copyButton1");
                    const closeButton = modalElement.querySelector("#closeButton");

                    copyButton1.addEventListener("click", () => {
                        xpathTextarea1.select();
                        document.execCommand("copy");
                        copyButton1.textContent = "Ok!";
                    });

                    //remueve el modal del DOM al presionar cerrar
                    closeButton.addEventListener("click", () => {
                        xpathTextarea1.innerHTML = "";
                        modal.style.display = "none";
                        modal.remove();
                    });

                    document.body.appendChild(modal);

                })
                .catch(error => {
                    alert("Error de conexión con la API");
                });
            }});
    }//fin else
});

