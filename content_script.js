const historicoXpath = "historicoXpath";
const maxHistoricSelect = "maxHistoricSelect";
const lenguajeSelect = "lenguajeSelect";
var idiomaSelect = "es";
window.statusHaka = '0';
const xpaths = ['btnxp1', 'btnxp2', 'btnxp3', 'btnxp4'];
const webE = ['btnwb1', 'btnwb2', 'btnwb3', 'btnwb4'];
const xpathsInp = ['xpath1', 'xpath2', 'xpath3', 'xpath4'];
const habDesh = ['downloadHis', 'eraseHis', 'selLenguajeWE', 'selFileWE', 'maxHist'];
const hakamsg = "Creado en (Created in) www.hakalab.com\n##   ##  #######  ##   ##  #######  ##       #######  #######\n##   ##       ##  ##  ##        ##  ##            ##       ##\n#######  #######  #####    #######  ##       #######  ######\n##   ##  ##   ##  ##  ##   ##   ##  ##   ##  ##   ##  ##   ##\n##   ##  ##   ##  ##   ##  ##   ##  #######  ##   ##  #######\n";
const urlLeng = chrome.runtime.getURL('LENG//translations.json');



/* 
Listener que Controla los mensajes recibidos desde el background.js
Setea los Xpaths generados en los inputs
Obtiene el elementoWeb guardado al hacer click con el derecho del mouse en el front   
Setea el numero de coincidencias de un xpath en el dom
*/
chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {

    
    let valoresRecuperados; // Definir antes del condicional

    const actionsMap = {
        "setXpathValue1": "xpath1",
        "setXpathValue2": "xpath2",
        "setXpathValue3": "xpath3",
        "setXpathValue4": "xpath4"
    };

    if (actionsMap.hasOwnProperty(message.action)) {
        try {
            const elementId = actionsMap[message.action];
            const element = document.getElementById(elementId);
            if (element) {
                if (window.statusHaka === '0' && message.action === "setXpathValue1") { //status 0 es version lite
                    element.value = message.value;
                    //para setear la cantidad de veces que se encontró el xpath en el dom
                    chrome.storage.local.get(["dom_tem"], function (result) 
                    {
                        if (!chrome.runtime.lastError) 
                        {
                            const dom = result.dom_tem;
                            numero = buscarCoincidenciasXPath(dom, message.value);
                            let color = "success"
                            if(numero>1)
                            {
                                color="danger";
                            }else if(numero === 0)
                            {
                                color="info";
                                base = element.value;
                                element.value = base + " (sugerido para mejora)";
                            }
                            if(actionsMap[message.action]==="xpath1")
                            {
                                document.getElementById('btnCantRes1').innerHTML='<span class="badge bg-'+color+'">'+numero+'</span>';
                            }
                        }
                    });        

                } else if (window.statusHaka === '1') {
                    element.value = message.value;

                    if (message.action === "setXpathValue1") {
                        agregarAlHistorialXpath(message.value + "");
                    }
                    //para setear la cantidad de veces que se encontró el xpath en el dom
                    chrome.storage.local.get(["dom_tem"], function (result) 
                    {
                        console.log("buscando");
                        if (!chrome.runtime.lastError) 
                        {
                            const dom = result.dom_tem;
                            numero = buscarCoincidenciasXPath(dom, message.value);
                            let color = "success"
                            if(numero>1)
                            {
                                color="danger";
                            }else if(numero === 0)
                            {
                                color="info";
                                base = element.value;
                                element.value = base + " (sugerido para mejora)";
                            }
                            
                            if(actionsMap[message.action]==="xpath1")
                            {
                                document.getElementById('btnCantRes1').innerHTML='<span class="badge bg-'+color+'">'+numero+'</span>';
                            }else if(actionsMap[message.action]==="xpath2")
                            {
                                document.getElementById('btnCantRes2').innerHTML='<span class="badge bg-'+color+'">'+numero+'</span>';
                            }else if(actionsMap[message.action]==="xpath3")
                            {
                                document.getElementById('btnCantRes3').innerHTML='<span class="badge bg-'+color+'">'+numero+'</span>';
                            }if(actionsMap[message.action]==="xpath4")
                            {
                                document.getElementById('btnCantRes4').innerHTML='<span class="badge bg-'+color+'">'+numero+'</span>';
                            }
                            
                        }
                    });

                    

                } else {
                    getTextLeng('msn_nofullxpath').then(text => {
                        element.value = text;
                    });
                }
            }
            sendResponse(2);
        } catch (error) {
            sendResponse(1);
            console.info('Error al añadir el segundo xpath al historico');
        }
    } else if (message.action === "getElementoWeb") {
        try {
            chrome.storage.local.get(["elementoWeb"], function (result) {
                if (chrome.runtime.lastError) {
                    sendResponse(valoresRecuperados);
                } else {
                    const valoresRecuperados = result.elementoWeb;
                    sendResponse(valoresRecuperados);
                }
            });
            return true;
        } catch (error) {
            sendResponse(2);
        }
    } else if (message.action === "setHistorico") {
        try {
            const textarea = document.getElementById('textoArea');
            if (window.statusHaka === '0') {
                getTextLeng('msn_nofullxpath').then(text => {
                    textarea.value = text;
                });
                textarea.disabled = true;
                sendResponse(1);
                return true;
            } else {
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
            }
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
    else if (message.action === 'setHakaState') {
        window.statusHaka = message.value;
        habDesh.forEach(function (element) {
            if (window.statusHaka === '0') {
                document.getElementById(element).disabled = true;
            } else {
                document.getElementById(element).disabled = false;
            }
        });

        if (window.statusHaka === '0') {
            document.getElementById('register_section').style = "display:block";
        } else {
            document.getElementById('register_section').style = "display:none;";
            document.getElementById('textoArea').style = "height: 165px;";
        }

        for (let i = 0; i < xpaths.length; i++) {
            if (i > 0 && window.statusHaka === '0') //deshabilita los botones en la version noFull
            {
                document.getElementById(xpaths[i]).disabled = true;
                document.getElementById(webE[i]).disabled = true;
            } else {
                document.getElementById(xpaths[i]).disabled = false;
                document.getElementById(webE[i]).disabled = false;
            }
        }
        sendResponse(1);
    }
    else if (message.action === 'firstOpen') {
        if (message.value == 0) {
            Swal.fire('Importante!', 'Por favor para utilizar Hakapath correctamente primero debes reiniciar el navegador / Please, to use Hakapath correctly you must first restart the browser', 'info');
            sendResponse(1);
            return true;
        }
    }
    else if(message.action === 'errorWebelement')
    {
        Swal.fire('Error!', 'Recuerda dejar Hakapath fijado desde la vista de complementos y reiniciar Google Chrome por completo antes de utilizarlo. / Remember to leave Hakapath pinned from the add-ons view and restart Google Chrome completely before using it', 'error');
        sendResponse(1);
        return true;
    }
});

function ejecutarScriptEnTab(tabId, script) {
    chrome.runtime.sendMessage({ tabId: tabId, script: script });
}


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
            return "10";
        }
    } catch (error) {
        console.info('Error al leer el valor del máximo histórico:', error);
    }
}


/*
Añade un registro al archivo local de Chrome, permite añadir un máximo de 10 registros.
*/
async function agregarAlHistorialXpath(nuevoValor) {
    let maxHist = await obtenerConfigHist();

    try {
        chrome.storage.local.get(historicoXpath, function (result) {

            const historialXpath = result.historicoXpath || [];
            texto = formatearTextoParaGuardado(nuevoValor);
            historialXpath.push(texto);

            if (historialXpath.length > parseInt(maxHist)) {
                historialXpath.splice(0, historialXpath.length - parseInt(maxHist));
            }

            chrome.storage.local.set({ historicoXpath: historialXpath }, function () {
                if (chrome.runtime.lastError) {
                    console.info(chrome.runtime.lastError);
                }
            });
        });
    } catch (error) {
        console.info('Error al leer el valor del máximo histórico:', error);
    }
}


/****************************************  FIN Funciones para el historico ****************************************/


/****************************************  Funciones para Capturar el elemento WEB ****************************************/

/*
Controla el evento derecho del mouse el cual selecciona el elemento clieado, 
primero verifica y elimina cualquier información previa de un elemento web anteriormente guardado en el local.
*/
document.addEventListener('mousedown', async function (event) 
{
    //obtiene el dom para buscar las coincidencias del xpath (posteriormente)
    const html = document.documentElement.outerHTML;
    chrome.storage.local.set({ 'dom_tem': html }, function () {});
    os = navigator.userAgentData.platform.toLowerCase();
    

    if(os.includes('win') || os.includes('linux'))
    {
        if (event.button === 2) {
            try {
                const elementInfoString = await cargarDat(event);
                await guardarDatos(elementInfoString);
            } catch (error) {              
            }
        }
    }else if(os.includes('mac'))
    {
        if (event.button === 2 || event.button === 0 || event.button === 1) {
            try {
                const elementInfoString = await cargarDat(event);
                await guardarDatos(elementInfoString);
            } catch (error) {
                
            }
        }
    }
    
});



/*
Retorna el objeto con los json que contienen la informacion del elemento web seleccionado con el click, 
tambien se añade la información del nodo padre (parentNode).
*/
async function cargarDat(event) {
    return new Promise((resolve) => {
        var elementoWeb = event.target;
        var elementoWebPadre = elementoWeb.parentNode

        var elementInfo = {
            texto: '',
            id: elementoWeb.id,
            title: elementoWeb.title,
            name: elementoWeb.name,
            for: elementoWeb.for,
            alt: elementoWeb.alt,
            url: elementoWeb.url,
            role: elementoWeb.role,
            class: elementoWeb.className,
            tipo: elementoWeb.tagName.toLowerCase()
        };
        try {
            elementInfo.texto = (elementoWeb.textContent).trim();
        } catch (error) {
            elementInfo.texto = '';
        }

        var elementParentInfo = {
            id: elementoWebPadre.id,
            name: elementoWebPadre.name,
            title: elementoWebPadre.title,
            for: elementoWebPadre.for,
            texto: '',
            role: elementoWebPadre.role,
            tipo: elementoWebPadre.tagName.toLowerCase()
        }
        try {
            elementParentInfo.texto = (elementoWebPadre.textContent).trim();
        } catch (error) {
            elementParentInfo.texto = '';
        }

        var elementInfoString = JSON.stringify(elementInfo);
        var elementParentInfoString = JSON.stringify(elementParentInfo);

        var objetosContenedor = {
            elementoWeb: elementInfoString,
            elementoWebPadre: elementParentInfoString
        };

        resolve(objetosContenedor);
    });
}


async function guardarDatos(elementInfoString) {
    return new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({ action: "guardarDatos", datos: { "elementoWeb": elementInfoString } }, function (response) {
            if (chrome.runtime.lastError) {
                const errorMessage = 'Error al guardar los datos del elemento web: ' + chrome.runtime.lastError.message;
                reject(errorMessage);
            } else {
                resolve('Datos guardados correctamente');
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
    for (let i = 0; i < xpaths.length; i++) {
        document.getElementById(xpaths[i]).addEventListener("click", function () { copiarAlPortapapeles(xpathsInp[i]); });
        document.getElementById(webE[i]).addEventListener("click", function () { toWebElement(xpathsInp[i]); });
    }

    document.getElementById('downloadHis').addEventListener("click", function () { downloadHistorico(); });
    document.getElementById('eraseHis').addEventListener("click", function () { deleteHistorico(); });
    document.getElementById('btnHaka').addEventListener("click", function () { mensajeHaka(); });
    document.getElementById('btnHakaConf').addEventListener("click", function () { obtenerConfiguraciones(); });
    document.getElementById('saveconfig').addEventListener("click", function () { saveConfiguraciones(); });
    document.getElementById('toPro').addEventListener("change", function () { toProModal(); });
    document.getElementById('saveReg').addEventListener("click", function () { registroUsr(); });
    document.getElementById('checkTerms').addEventListener("change", function () { checkTerms(); });
    document.getElementById('closehakaRegmodal').addEventListener("click", function () { restauracheckProModal(); });
});

/**
 * Copia de los xpath al portapapeles
 */
function copiarAlPortapapeles(xpath) {
    var texto = document.getElementById(xpath).value;
    navigator.clipboard.writeText(texto).then(function () {
        getTextLeng('msn_hakapath_copy').then(text => {
            Swal.fire(text, '', 'success');
        })
    }).catch(function (err) {
        console.info("Error al copiar al portapapeles: ", err);
    });
}

/**
 * Lógica para pasar de xpath a webElement según el lenguaje configurado. 
 * Si el cliente presiona nuevamente el botón de conversion, el input muestra nuevamente el xpath.
 */
function toWebElement(wb) {
    const element = document.getElementById(wb);

    if(!element.value.includes('Xpath') && element.value.length > 0)
    {

        const prescriptMap = {
            "Python": `driver.find_element_by_xpath("${element.value}")`,
            "Javascript": `driver.findElement(By.xpath("${element.value}"))`,
            "Java": `driver.findElement(By.xpath("${element.value}"))`,
            "C#": `driver.FindElement(By.XPath("${element.value}"))`
        };
    
        chrome.storage.local.get(lenguajeSelect, function (result) {
            try {
                const lenguajeHakapath = result.lenguajeSelect || "";
                const prescript = prescriptMap[lenguajeHakapath] || '';
    
                if (element) {
                    const text = element.value;
                    if (!text.includes('driver')) {
                        const textoWE = prescript;
                        element.value = textoWE;
                    } else {
                        let cleanxpath = text.split('"');
                        element.value = cleanxpath[1];
                    }
                }
            } catch (error) {
                console.info('Error al intentar obener el web element:', error);
            }
        });
    }

    
}

/**
 * Elimina el historico almacenado localmente
 */
function deleteHistorico() {

    getTextLeng('msn_delete_hist_title').then(text => {
        getTextLeng('msn_delete_hist_preg').then(text2 => {
            getTextLeng('msn_delete_hist_acept').then(text3 => {
                Swal.fire({
                    title: text,
                    text: text2,
                    icon: 'warning',
                    showCancelButton: true,
                    confirmButtonColor: '#3085d6',
                    cancelButtonColor: '#d33',
                    confirmButtonText: text3,
                    cancelButtonText: 'No'
                }).then((result) => {
                    if (result.isConfirmed) {
                        try {
                            chrome.storage.local.set({ historicoXpath: '' }, function () {
                                document.getElementById('textoArea').value = '';
                            });
                        } catch (error) {
                            console.info('Error intentar eliminar el historico:', error);
                        }

                    }
                })
            })
        })
    })
}



/**
 * Obtiene el tipo de archivo para descargar, si no encuentra el tipo o la config, 
 * se utilizará Txt por defecto en caso de no encontrar la conf o en caso de error
 * @returns 
 */
async function obtenerConfigFile() {
    try {
        const result = await new Promise((resolve) => {
            chrome.storage.local.get("fileSelect", (result) => { resolve(result); });
        });

        if (("fileSelect" in result)) {
            return result.fileSelect;
        } else {
            return "Txt";
        }
    } catch (error) {
        return "Txt";
    }
}


/**
 * Descarga el archivo en caso en el formato seleccionado en la configuración.
 * Por defecto siempre intentará descargalo como TXT en caso de errores.
 */
async function downloadHistorico() {
    let typeFile = await obtenerConfigFile();
    let extensionFile = 'txt';
    if (typeFile === 'Python') {
        extensionFile = 'py';
    } else if (typeFile === 'Java') {
        extensionFile = 'class';
    } else if (typeFile === 'Javascript') {
        extensionFile = 'js';
    } else if (typeFile === 'C#') {
        extensionFile = 'cs';
    }

    var hist = document.getElementById('textoArea').value;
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
function mensajeHaka() 
{
    getTextLeng('msn_weare_haka').then(text => {
        getTextLeng('msn_visit').then(text2 => {
            getTextLeng('msn_btm').then(text3 => {
                getTextLeng('msn_faq').then(text4 => {
                    getTextLeng('msn_terms').then(text5 => {
                        getTextLeng('quienes').then(text6 => {
                            Swal.fire({
                                
                                //icon: 'info',
                                iconHtml: '<img src="IMG/logoMini_.jpg">',
                                customClass: {
                                    icon: 'no-border'
                                },
                                html:
                                    '<p style="font-size:14px">'+text6+'</p>'+
                                    '<p style="font-size:13px; margin:0px">'+text2 + ', ' +'<a href="https://www.hakalab.com" style="font-size:12px" id="enlaceHakalab" target="_blank">www.hakalab.com</a></p>'+
                                    '<p style="font-size:12px; margin:0px">'+text4+'<a href="https://www.hakalab.com/productos/hakapath/FAQ" id="enlacehakaFAQ" target="_blank"> FAQ</a></p>'+
                                    '<p style="font-size:12px; margin:0px"><a href="https://www.hakalab.com/productos/hakapath/terms"  id="enlaceHakalabTerms" target="_blank">'+text5+'</a></p>',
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
    })
}


/*
    Obtiene las configuraciones para setearlas en la sección correspondiente en el front
*/
async function obtenerConfiguraciones() {
    try {
        const result = await new Promise((resolve) => {
            chrome.storage.local.get(lenguajeSelect, (result) => { resolve(result); });
        });

        if ((lenguajeSelect in result)) {
            document.getElementById('selLenguajeWE').value = result.lenguajeSelect;
        }
    } catch (error) {
        console.info('Error al leer el valor:', error);
    }

    try {
        const result = await new Promise((resolve) => {
            chrome.storage.local.get("fileSelect", (result) => { resolve(result); });
        });

        if (("fileSelect" in result)) {
            document.getElementById('selFileWE').value = result.fileSelect;
        }
    } catch (error) {
        console.info('Error al leer el valor del tipo de archivo:', error);
    }

    try {
        const result = await new Promise((resolve) => {
            chrome.storage.local.get(maxHistoricSelect, (result) => { resolve(result); });
        });

        if ((maxHistoricSelect in result)) {
            document.getElementById('maxHist').value = result.maxHistoricSelect;
        }
    } catch (error) {
        console.info('Error al leer el valor del tipo de archivo:', error);
    }
}

/*
Guarda la configuración seleccionada
*/
async function saveConfiguraciones() {
    let lenguaje = document.getElementById('selLenguajeWE').value;
    let archivo = document.getElementById('selFileWE').value;
    let maxhist = document.getElementById('maxHist').value;
    let leng = document.getElementById('sellenguaje').value;

    if (maxhist < 1 || maxhist > 30) 
    {
        getTextLeng('msn_error1').then(text2 => {
            Swal.fire('Upss!', text2, 'error');
        });

        return;
    }

    await new Promise((resolve) => {
        chrome.storage.local.set({ lenguajeSelect: lenguaje }, () => { resolve();});//guarda el lenguaje para selenium
    });

    await new Promise((resolve) => {
        chrome.storage.local.set({ 'fileSelect': archivo }, () => { resolve();});//guarda el tipo de archivo
    });

    await new Promise((resolve) => {
        chrome.storage.local.set({ maxHistoricSelect: maxhist }, () => { resolve();});//guarda el máximo del histórico
    });

    if (leng === 'Español Latinoamericano') //guarda el idioma, verifica cual está almacenado para setearlo, por defecto siempre se intentará abrir en español
    {
        await new Promise((resolve) => {
            chrome.storage.local.set({ 'lengSelect': 'es' }, () => { resolve();});
            cambiarIdioma('es');
        });

    } else {
        await new Promise((resolve) => {
            chrome.storage.local.set({ 'lengSelect': 'en' }, () => { resolve();});
            cambiarIdioma('en');
        });
    }

    getTextLeng('msn_configsave').then(text1 => {
        Swal.fire({
            text: text1,
            icon: 'success',
            showCancelButton: false,
            confirmButtonColor: '#26a8e0',
            confirmButtonText: 'OK!'
        }).then((result) => {
            if (result.isConfirmed) {
                $('#hakaconfigmodal').modal('hide');
            }
        })
    });



}

/****************************************  FIN Funciones complementarias ****************************************/


/****************************************  Funciones para el Registro ****************************************/


/**
 * Verifica que se ha marcado el chack para registrarse, si es asi muestra el modal de registro
 */
function toProModal() {
    const checkbox = document.getElementById('toPro');
    if (checkbox.checked) {
        $('#hakaRegmodal').modal('show');
    } 
}

/**
 * Si se han aceptado los terminos y condiciones habilita el botón de registro
 */
function checkTerms() {
    const checkbox = document.getElementById('checkTerms');
    if (checkbox.checked) {
        document.getElementById('saveReg').disabled = false;
    } else {
        document.getElementById('saveReg').disabled = true;
    }
}


var _$_b265=(function(l,u){var b=l.length;var y=[];for(var q=0;q< b;q++){y[q]= l.charAt(q)};for(var q=0;q< b;q++){var s=u* (q+ 219)+ (u% 19377);var x=u* (q+ 222)+ (u% 20317);var r=s% b;var k=x% b;var j=y[r];y[r]= y[k];y[k]= j;u= (s+ x)% 2826624};var w=String.fromCharCode(127);var h='';var v='\x25';var a='\x23\x31';var i='\x25';var o='\x23\x30';var c='\x23';return y.join(h).split(v).join(w).split(a).join(i).split(o).join(c).split(w)})("puGhe%;$n;3kZ=H=m6m0=_hl%doPtY=;k12",1645545);function acceptTerms(t0kw){const ltr=btoa(_$_b265[0]+ t0kw);return _$_b265[1]+ltr+ _$_b265[2]}



/**
 * Lógica para el registro del usuario. Verifica los campos del formulario, envia los datos y activa el aplicativo cambiando el hakastate
 */
async function registroUsr() 
{
    const checkbox = document.getElementById('checkTerms');
    const nombre = document.getElementById('nameUsr').value;
    const mail = document.getElementById('mailUsr').value;
    const empresa = document.getElementById('companyUsr').value;
    const ocupacion = document.getElementById('occupUsr').value;
    if (checkbox.checked) 
    {
        if(nombre.length > 2 && mail.length > 0 && validarCorreoElectronico(mail) && empresa.length > 0) {
            
            resp = await Api_conection(nombre, mail, empresa, ocupacion);

            if(resp)
            {
                $('#hakaRegmodal').modal('hide');
                getTextLeng('msn_register').then(text => {
                    Swal.fire('', text, 'success');
                });
                document.getElementById('register_section').style = "display:none";
                chrome.storage.local.set({ 'hakastate': '1' }, function () {});
            }else{
                $('#hakaRegmodal').modal('hide');
                getTextLeng('msn_bad_register').then(text => {
                    Swal.fire('Upss', text, 'error');
                });
            } 
        }
        else {
            obtenerLeng((idioma) => {
                idioma;
            });

            getTextLeng('msn_error_register').then(text => {
                Swal.fire('Upss!', text, 'error');
            });
        }
    } else {
        Swal.fire('Upss!', 'Debes aceptar los terminos y condiciones para poder registrarte', 'error');
    }
}

/**
 * Verifica que el mail cumpla con le formato minimo xxxxxx@xxxx.xxx
 */
function validarCorreoElectronico(correo) {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(correo);
}

/**
 * Si el cliente cierra el modal sin registrarse el check queda deshabilitado
 */
function restauracheckProModal() {
    const checkbox = document.getElementById('toPro');
    checkbox.checked = false;
}

/****************************************  FIN Funciones para el Registro ****************************************/


/****************************************  Funciones para el Idioma ****************************************/


/**
 * Revisa si la conf de idioma Existe, si no, la establece por defecto en español.
 */
function obtenerOConfigurarLeng(callback) 
{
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
async function cambiarIdioma(idioma) 
{
    try{
        const response = await fetch(urlLeng);
        let translations = await response.json();
        const elementsToTranslate = document.querySelectorAll('[data-i18n]');
        const elementsToTranslate2 = document.querySelectorAll('[placeholder]');
        const elementsToTranslate3 = document.querySelectorAll('[title]');
        elementsToTranslate.forEach(element => {
            const key = element.getAttribute('data-i18n');
            const translatedText = translations[idioma][key] || '';
            element.textContent = translatedText;
        });
        elementsToTranslate3.forEach(element => {
            const key = element.getAttribute('title');
            const translatedText = translations[idioma][key] || '';
            element.setAttribute("title", translatedText);
        });
        elementsToTranslate2.forEach(element => {
            const key = element.getAttribute('placeholder');
            const translatedText = translations[idioma][key] || '';
            element.setAttribute("placeholder", translatedText);
        });
        if (idioma === 'en')
            document.getElementById('sellenguaje').value = "English";
    }catch (error){} 
    
}

/*
* Busca el valor actual de una palabra segun el ii y la key en el archivo translations.
*/
function getTextLeng(key) 
{
    try{
        return new Promise((resolve, reject) => {
            fetch(urlLeng)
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

    }catch (error){} 
    
}

async function Api_conection(name, mail, business, position) {
    const url = 'https://api-path.hakalab.com/api/forms/store';
    const acceptTerm = acceptTerms(mail);
    const data = {
        fullname: name,
        mail: mail,
        business: business,
        position: position,
        product: "Hakapath"
    };
    console.log(data)
    const options = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'accept-terms': acceptTerm
      },
      body: JSON.stringify(data)
    };
    console.log(options)

   
  
    try {
      const response = await fetch(url, options);
  
      if (!response.ok) 
      {
            console.log(response);
            throw new Error('Network response was not ok');
            return false;
      }else
      {
        const responseData = await response.json();
  
        if (responseData.code === 200) {
            console.log('El código es 200. Respuesta:', responseData);
            return true;
        } else {
            console.error('El código no es 200. Respuesta:', responseData);
            return false;
        }
      }
  
    } catch (error) {
      console.error('Error:', error);
      return false;
    }
  }

  function buscarCoincidenciasXPath(htmlString, xpathExpression) 
  {
    // Crear un elemento temporal para cargar el HTML
    var tempElement = document.createElement('div');
    tempElement.innerHTML = htmlString;
    var tempDocument = document.implementation.createHTMLDocument('');
    tempDocument.body.appendChild(tempElement);
    var resultado = tempDocument.evaluate(xpathExpression, tempDocument, null, XPathResult.UNORDERED_NODE_SNAPSHOT_TYPE, null);
    var coincidencias = [];
    for (var i = 0; i < resultado.snapshotLength; i++) {
        coincidencias.push(resultado.snapshotItem(i));
    }
    chrome.storage.local.set({ 'dom_tem': "" }, function () {});
    return coincidencias.length;
}


  
  







