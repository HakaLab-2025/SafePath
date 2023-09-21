    const historicoXpath = "historicoXpath";
    const maxHistoricSelect = "maxHistoricSelect";
    const lenguajeSelect = "lenguajeSelect";
    var idiomaSelect = "es";

    
    
    /* 
    Listener que Controla los mensajes recibidos desde el background.js
    Setea los Xpaths generados en los inputs
    Obtiene el elementoWeb guardado al hacer click con el derecho del mouse en el front   
    */
    chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) 
    {
        let valoresRecuperados; // Definir antes del condicional

        const actionsMap = {
            "setXpathValue1": "xpath1",
            "setXpathValue2": "xpath2",
            "setXpathValue3": "xpath3",
            "setXpathValue4": "xpath4"
        };
        
        if (actionsMap.hasOwnProperty(message.action)) {
            try{
                const elementId = actionsMap[message.action];
                const element = document.getElementById(elementId);
                if (element) {
                    element.value = message.value;
                    if (message.action === "setXpathValue2") {
                        agregarAlHistorialXpath(message.value + "");
                    }
                }
            }catch(error)
            {
                console.error('Error al añadir el segundo xpath al historico');
            }
            
        } else if (message.action === "getElementoWeb") {

            try{
                chrome.storage.local.get(["elementoWeb"], function (result) {
                    const valoresRecuperados = result.elementoWeb;
                    sendResponse(valoresRecuperados);
                });
                return true;
            }catch(error)
            {
                console.error('Error al intentar leer el elementoWeb');
            }
        } else if (message.action === "setHistorico") {

            try{
                chrome.storage.local.get([historicoXpath], function (result) {
                    const historicoXpathz = result.historicoXpath;
                    let textoA = "";
                    if (historicoXpathz && historicoXpathz.length > 0) 
                    {
                        for (let i = historicoXpathz.length - 1; i >= 0; i--) {
                            textoA = textoA + historicoXpathz[i] + "";
                        }
                    }
                    document.getElementById('textoArea').value = textoA;
                    sendResponse(valoresRecuperados);
                });
                return true;
            }catch(error)
            {
                console.error('Error al intentar leer el historico');
            }
        }else if (message.action === "setIdioma") 
        {
            try {
                obtenerOConfigurarLeng((idioma) => {
                    idiomaSelect = idioma;
                    cambiarIdioma(idioma);
                    //sendResponse({ status: true, idioma: idioma });
                });
                return true;
            } catch (error) {
                console.error('Error en el lenguaje', error);
            }
        
        } 
        
    });



    /*
    Formatea el texto para dejarlo como un listado dentro del archivo local de Chrome
    */
    function formatearTextoParaGuardado(texto) 
    {
        texto = texto.trim().replace(/(\r\n|\n|\r)/gm, "");
        texto += "\n";
        return texto;
    }


    /*
    Retorna el total configurado para el máximo histórico, si no lo encuenta setea en el valor por defecto -> 10
    */    
    async function obtenerConfigHist() 
    {
        try {
            const result = await new Promise((resolve) => {
                chrome.storage.local.get(maxHistoricSelect, (result) => {resolve(result);});
            });
    
            if ((maxHistoricSelect in result)){
                return result.maxHistoricSelect;
            }else{
                return "10";
            } 
        } catch (error){
            console.error('Error al leer el valor del máximo histórico:', error);
        }
    }


    /*
    Añade un registro al archivo local de Chrome, permite añadir un máximo de 10 registros.
    */ 
    async function agregarAlHistorialXpath(nuevoValor) 
    {
        let maxHist = await obtenerConfigHist();

        try{
            chrome.storage.local.get(historicoXpath, function(result) 
            {
                if (chrome.runtime.lastError) 
                {
                    console.error(chrome.runtime.lastError);
                }else 
                {
                    const historialXpath = result.historicoXpath || [];
                    texto = formatearTextoParaGuardado(nuevoValor);
                    historialXpath.push(texto);

                    if (historialXpath.length > parseInt(maxHist)) 
                    {
                        historialXpath.splice(0, historialXpath.length - parseInt(maxHist));
                    }
            
                    chrome.storage.local.set({ historicoXpath: historialXpath }, function() 
                    {
                        if (chrome.runtime.lastError) 
                        {
                            console.error(chrome.runtime.lastError);
                        }else{
                            console.log(historialXpath);
                        }
                    });
                }
            });
        }catch (error){
            console.error('Error al leer el valor del máximo histórico:', error);
        }
    }


    /*
    Controla el evento derecho del mouse el cual selecciona el elemento clieado, 
    primero verifica y elimina cualquier información previa de un elemento web anteriormente guardado en el local.
    */
    document.addEventListener('mouseup', async function (event) 
    {
        if (event.button === 2)
        {
            const elementInfoString  = await cargarDat(event);
            await eliminarDatos();
            await guardarDatos(elementInfoString);
        }
    });

    /*
    Retorna el objeto con los json que contienen la informacion del elemento web seleccionado con el click, 
    tambien se añade la información del nodo padre (parentNode).
    */
    async function cargarDat(event)
    {
        return new Promise((resolve) => 
        {
            var elementoWeb = event.target;
            var elementoWebPadre = elementoWeb.parentNode

            var elementInfo = {
                id: elementoWeb.id,
                name: elementoWeb.name,
                texto: '',
                title: elementoWeb.title,
                for: elementoWeb.for,
                alt: elementoWeb.alt,
                class: elementoWeb.className,
                url: elementoWeb.url,
                role: elementoWeb.role,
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
            try{
                elementParentInfo.texto = (elementoWebPadre.textContent).trim();
            }catch(error){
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

    async function eliminarDatos() {
        try {
            return new Promise((resolve) => {
                chrome.runtime.sendMessage({ action: "eliminarDatos" }, function() {resolve();});
                //return true;
            });
        } catch (error) {
            console.error('Error al enviar el mensaje para eliminar datos:', error);
        }    
    }

    async function guardarDatos(elementInfoString) {
        return new Promise((resolve) => {
            try{
                chrome.runtime.sendMessage({ action: "guardarDatos", datos: { "elementoWeb": elementInfoString } }, function() {resolve();});
            }catch (error) {
                console.error('Error guarda los datos del elemento web:', error);
            }  
        });
    }


    /**
     * Activa lo necesario al finalizar la carga de contenido en el DOM, eventos clicks
     */
    document.addEventListener("DOMContentLoaded", function() 
    {
        xpaths = ['btnxp1','btnxp2','btnxp3','btnxp4'];
        webE = ['btnwb1','btnwb2','btnwb3','btnwb4'];
        xpathsInp = ['xpath1','xpath2','xpath3','xpath4'];
        for(let i = 0; i<xpaths.length; i++)
        {
            document.getElementById(xpaths[i]).addEventListener("click", function() {copiarAlPortapapeles(xpathsInp[i]);});
            document.getElementById(webE[i]).addEventListener("click", function() {toWebElement(xpathsInp[i]);});
        }

        document.getElementById('downloadHis').addEventListener("click", function() {downloadHistorico();});
        document.getElementById('eraseHis').addEventListener("click", function() {deleteHistorico();});
        document.getElementById('btnHaka').addEventListener("click", function() {mensajeHaka();});
        document.getElementById('btnHakaConf').addEventListener("click", function() {obtenerConfiguraciones();});
        document.getElementById('saveconfig').addEventListener("click", function() {saveConfiguraciones();});
        document.getElementById('toPro').addEventListener("change", function() {toProModal();});
        document.getElementById('saveReg').addEventListener("click", function() {registroUsr();}); 
        document.getElementById('checkTerms').addEventListener("change", function() {checkTerms();}); 
        document.getElementById('closehakaRegmodal').addEventListener("click", function() {restauracheckProModal();}); 
        
        //cargarTraducciones().then(() => {
          //  cambiarIdioma(getIdioma());
        //});
        
    });

    /**
     * Función para el copiado de los xpath al portapapeles
     */
    function copiarAlPortapapeles(xpath) 
    {
        var texto = document.getElementById(xpath).value;
        navigator.clipboard.writeText(texto).then(function() 
        {
            getTextLeng('msn_hakapath_copy').then(text => {
                Swal.fire(text,'','success');
            })
        }).catch(function(err) {
            console.error("Error al copiar al portapapeles: ", err);
        });
    }

    /**
     * Lógica para pasar de xpath a webElement según el lenguaje configurado. 
     * Si el cliente presiona nuevamente el botón de conversion, el input muestra nuevamente el xpath.
     */
    function toWebElement(wb) 
    {
        const element = document.getElementById(wb);
        const prescriptMap = {
            "Python": `driver.find_element_by_xpath("${element.value}")`,
            "Javascript": `driver.findElement(By.xpath("${element.value}"))`,
            "Java": `driver.findElement(By.xpath("${element.value}"))`,
            "C#": `driver.FindElement(By.XPath("${element.value}"))`
        };
    
        chrome.storage.local.get(lenguajeSelect, function(result) 
        {
            try{
                const lenguajeHakapath = result.lenguajeSelect || "";    
                const prescript = prescriptMap[lenguajeHakapath] || '';
        
                if (element) {
                    const text = element.value;
                    if (!text.includes('driver')) {
                        const textoWE = prescript;
                        element.value = textoWE;
                    }else{
                        let cleanxpath = text.split('"');
                        element.value = cleanxpath[1];
                    }
                }
            }catch (error) {
                console.error('Error al intentar obener el web element:', error);
            }  
        });
    }
    
    /**
     * Elimina el historico almacenado localmente
     */
    function deleteHistorico()
    {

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
                        if (result.isConfirmed) 
                        {
                            try{
                                chrome.storage.local.set({ historicoXpath: '' }, function() 
                                {
                                    document.getElementById('textoArea').value = '';
                                }); 
                            }catch (error) {
                                console.error('Error intentar eliminar el historico:', error);
                            } 
                            
                        }
                    })
                })
            })
        })

        
    }

    var hakamsg = "Creado en (Created in) www.hakalab.com\n##   ##  #######  ##   ##  #######  ##       #######  #######\n##   ##       ##  ##  ##        ##  ##            ##       ##\n#######  #######  #####    #######  ##       #######  ######\n##   ##  ##   ##  ##  ##   ##   ##  ##   ##  ##   ##  ##   ##\n##   ##  ##   ##  ##   ##  ##   ##  #######  ##   ##  #######\n";

    /**
     * Obtiene el tipo de archivo para descargar, si no encuentra el tipo o la config, se utilizará Txt por defecto
     * @returns 
     */
    async function obtenerConfigFile() 
    {
        try {
            const result = await new Promise((resolve) => {
                chrome.storage.local.get("fileSelect", (result) => {resolve(result);});
            });
    
            if (("fileSelect" in result)){
                return result.fileSelect;
            }else{
                return "Txt";
            } 
        } catch (error){
            return "Txt";
        }
    }



    async function downloadHistorico()
    {
        let typeFile = await obtenerConfigFile();
        let extensionFile = 'txt';
        if(typeFile==='Python')
        {
            extensionFile = 'py';
        }else if(typeFile==='Java'){
            extensionFile = 'class';
        }else if(typeFile==='Javascript'){
            extensionFile = 'js';
        }else if(typeFile==='C#'){
            extensionFile = 'cs';
        }


        var hist = document.getElementById('textoArea').value;
        hist = hist + "\n"+hakamsg
        var enlace = document.createElement('a');
        enlace.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(hist);
        enlace.download = 'historicoXpaths.'+extensionFile;
        enlace.style.display = 'none';
        document.body.appendChild(enlace);
        enlace.click();
        document.body.removeChild(enlace);
    }

    function mensajeHaka()
    {
        getTextLeng('msn_weare_haka').then(text => 
        {
            getTextLeng('msn_visit').then(text2 => 
            {
                getTextLeng('msn_btm').then(text3 => 
                {
                    Swal.fire({
                        title: '<strong>'+text+'</strong>',
                        icon: 'info',
                        html:
                        text2+', ' +
                        '<a href="https://www.hakalab.com" id="enlaceHakalab" target="_blank">www.hakalab.com</a>',
                        showCloseButton: false,
                        showCancelButton: false,
                        focusConfirm: false,
                        confirmButtonText:
                        '<i class="fa fa-thumbs-up"></i> '+text3,
                    });
                });    
            });

        })

          

            document.getElementById('enlaceHakalab').addEventListener('click', function (event) {
            event.preventDefault(); // Evita que el enlace se abra en el modal
            window.open('https://www.hakalab.com', '_blank'); // Abre el enlace en una nueva pestaña o ventana
        });
    }

    
    
    /*
        Obtiene las configuraciones para setearlas en la sección correspondiente
    */
    async function obtenerConfiguraciones() 
    {
        try {
            const result = await new Promise((resolve) => {
                chrome.storage.local.get(lenguajeSelect, (result) => {resolve(result);});
            });
    
            if ((lenguajeSelect in result)){
                document.getElementById('selLenguajeWE').value = result.lenguajeSelect;
            } 
        } catch (error) {
            console.error('Error al leer el valor:', error);
        }

        try {
            const result = await new Promise((resolve) => {
                chrome.storage.local.get("fileSelect", (result) => {resolve(result);});
            });
    
            if (("fileSelect" in result)){
                document.getElementById('selFileWE').value = result.fileSelect;
            } 
        } catch (error){
            console.error('Error al leer el valor del tipo de archivo:', error);
        }

        try {
            const result = await new Promise((resolve) => {
                chrome.storage.local.get(maxHistoricSelect, (result) => {resolve(result);});
            });
    
            if ((maxHistoricSelect in result)){
                document.getElementById('maxHist').value = result.maxHistoricSelect;
            } 
        } catch (error){
            console.error('Error al leer el valor del tipo de archivo:', error);
        }
    }

    /*
    Guarda la configuración seleccionada
    */
    async function saveConfiguraciones()
    {
        let lenguaje = document.getElementById('selLenguajeWE').value;
        let archivo = document.getElementById('selFileWE').value;
        let maxhist = document.getElementById('maxHist').value;
        let leng = document.getElementById('sellenguaje').value;

        if(maxhist <1 || maxhist>30)
        {
            getTextLeng('msn_error1').then(text2 => 
            {
                Swal.fire('Upss!',text2,'error');
            });
            
            return;
        }

        await new Promise((resolve) => {
            chrome.storage.local.set({ lenguajeSelect: lenguaje }, () => {resolve();});
        });

        await new Promise((resolve) => {
            chrome.storage.local.set({ 'fileSelect': archivo }, () => {resolve();});
        });

        await new Promise((resolve) => {
            chrome.storage.local.set({ maxHistoricSelect: maxhist }, () => {resolve();});
        });

        if(leng === 'Español Latinoamericano'){
            await new Promise((resolve) => {
                chrome.storage.local.set({ 'lengSelect': 'es' }, () => {resolve();});
                cambiarIdioma('es'); 
            });
            
        }else{
            await new Promise((resolve) => {
                chrome.storage.local.set({ 'lengSelect': 'en' }, () => {resolve();});
                cambiarIdioma('en'); 
            });
        }

        getTextLeng('msn_configsave').then(text1 => 
        {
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

    function toProModal()
    {
        const checkbox = document.getElementById('toPro');
        if (checkbox.checked) {
            $('#hakaRegmodal').modal('show');
        } else {
            console.log('Checkbox desmarcado: No acepto los términos y condiciones de uso.');
            // Aquí puedes agregar cualquier acción adicional que desees cuando se desmarque el checkbox.
        }
    }

    function checkTerms()
    {
        const checkbox = document.getElementById('checkTerms');
        if (checkbox.checked) {
            document.getElementById('saveReg').disabled = false;
        } else {
            document.getElementById('saveReg').disabled = true;
        }
    }

    function registroUsr()
    {
        const checkbox = document.getElementById('checkTerms');
        const nombre = document.getElementById('nameUsr').value;
        const mail = document.getElementById('mailUsr').value;
        const empresa = document.getElementById('companyUsr').value;
        if (checkbox.checked) {

            if(nombre.length>2 && mail.length>0 && validarCorreoElectronico(mail) && empresa.length>0)
            {
                //Aqui va la lógica de conexión a la API con la respuesta del registro
                $('#hakaRegmodal').modal('hide');
                getTextLeng('msn_register').then(text => 
                {
                    Swal.fire('',text,'success');
                });
                document.getElementById('register_section').style = "display:none";
            }else{
                obtenerLeng((idioma) => {
                    idioma;
                    //sendResponse({ status: true, idioma: idioma });
                });

                getTextLeng('msn_error_register').then(text => 
                {
                    Swal.fire('Upss!',text,'error');
                });
            }  
        } else {
            Swal.fire('Upss!','Debes aceptar los terminos y condiciones para poder registrarte','error');
        }
    }

    function validarCorreoElectronico(correo) {
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return regex.test(correo);
    }

    function restauracheckProModal()
    {
        const checkbox = document.getElementById('toPro');
        checkbox.checked = false;
    }

    function obtenerOConfigurarLeng(callback) 
    {
        chrome.storage.local.get("lengSelect", (data) => {
            const idioma = data.lengSelect || 'es';
            if (!data.lengSelect) {
                chrome.storage.local.set({ 'lengSelect': 'es' }, () => {
                    console.log("Lenguaje establecido a español ('es')");
                });
            } else {
                console.log("No se ha seteado el lenguaje, ya estaba");
            }
            callback(idioma);
        });
    }

    function obtenerLeng(callback) 
    {
        chrome.storage.local.get("lengSelect", (data) => {
            const idioma = data.lengSelect || 'es';
            callback(idioma);
        });
    }

    

    let translations;

    async function cargarTraducciones() {
        const response = await fetch('translations.json');
        translations = await response.json();
    }

   

    async function cambiarIdioma(idioma) 
    {
        await cargarTraducciones();
        const elementsToTranslate = document.querySelectorAll('[data-i18n]');
        elementsToTranslate.forEach(element => {
            const key = element.getAttribute('data-i18n');
            const translatedText = translations[idioma][key] || '';
            element.textContent = translatedText;
        });
    }


    function getTextLeng(key) {
        return new Promise((resolve, reject) => {
            fetch('translations.json')
                .then(response => {
                    if (!response.ok) {
                        throw new Error('Network response was not ok');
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

    




  
       
