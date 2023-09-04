
    /* 
    Controla los mensajes recibidos desde el background.js    
    */
    chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) 
    {
        if (message.action === "setXpathValue1") 
        {
            const element1 = document.getElementById('xpath1');
            if (element1) {
                element1.value = message.value;
            }
        }
        else if (message.action === "setXpathValue2") 
        {
            const element2 = document.getElementById('xpath2');
            if (element2) {
                element2.value = message.value;
                agregarAlHistorialXpath(message.value+"");
            }
        }
        else if (message.action === "setXpathValue3") 
        {
            const element3 = document.getElementById('xpath3');
            if (element3) {
                element3.value = message.value;
            }
        }
        else if (message.action === "setXpathValue4") 
        {
            const element4 = document.getElementById('xpath4');
            if (element4) {
                element4.value = message.value;
            }
        }
        else if(message.action === "getReturnValue")
        {
            chrome.storage.local.get(["elementoWeb"], function (result) 
            {
                valoresRecuperados = result.elementoWeb;
                sendResponse(valoresRecuperados);
            });
            return true;
        }
        else if(message.action === "setHistorico")
        {
            chrome.storage.local.get(["historicoXpath"], function (result) 
            {
                historicoXpathz = result.historicoXpath;
                let textoA="";
                for(i=historicoXpathz.length-1; i>=0; i--)
                {
                    textoA = textoA+historicoXpathz[i]+"";
                }
                document.getElementById('textoArea').value = textoA;
                sendResponse(valoresRecuperados);
            });
            return true;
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
    Añade un registro al archivo local de Chrome, permite añadir un maximo de 10 registros.
    */ 
    function agregarAlHistorialXpath(nuevoValor) 
        {
            console.log("Guardando: "+nuevoValor);
            chrome.storage.local.get("historicoXpath", function(result) 
            {
                if (chrome.runtime.lastError) 
                {
                    console.error(chrome.runtime.lastError);
                }else 
                {
                    const historialXpath = result.historicoXpath || [];
                    texto = formatearTextoParaGuardado(nuevoValor);
                    historialXpath.push(texto);

                    if (historialXpath.length > 10) 
                    {
                        historialXpath.splice(0, historialXpath.length - 10);
                    }
        
                    chrome.storage.local.set({ "historicoXpath": historialXpath }, function() 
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
    }



    document.addEventListener('mouseup', async function (event) 
    {
        if (event.button === 2)
        {
            const elementInfoString  = await cargarDat(event);
            await eliminarDatos();
            await guardarDatos(elementInfoString);
        }
    });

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

    async function eliminarDatos() {
        return new Promise((resolve) => {
            chrome.runtime.sendMessage({ action: "eliminarDatos" }, function() {
                resolve();
            });
            return true;
        });
    }

    async function guardarDatos(elementInfoString) {
        return new Promise((resolve) => {
            chrome.runtime.sendMessage({ action: "guardarDatos", datos: { "elementoWeb": elementInfoString } }, function() {
                resolve();
            });
        });
    }




    document.addEventListener("DOMContentLoaded", function() 
    {
        xpaths = ['btnxp1','btnxp2','btnxp3','btnxp4'];
        webE = ['btnwb1','btnwb2','btnwb3','btnwb4'];
        xpathsInp = ['xpath1','xpath2','xpath3','xpath4'];
        for(let i = 0; i<xpaths.length; i++)
        {
            document.getElementById(xpaths[i]).addEventListener("click", function() {
                copiarAlPortapapeles(xpathsInp[i]);
            });
            document.getElementById(webE[i]).addEventListener("click", function() {
                toWebElement(xpathsInp[i]);
            });

        }

        document.getElementById('downloadHis').addEventListener("click", function() {
            downloadHistorico();
        });
        document.getElementById('eraseHis').addEventListener("click", function() {
            deleteHistorico();
        });
        
        document.getElementById('btnHaka').addEventListener("click", function() {
            mensajeHaka();
        });
        
    });

    function copiarAlPortapapeles(xpath) {
        console.log("copiando");
        var texto = document.getElementById(xpath).value;
        navigator.clipboard.writeText(texto).then(function() {
            Swal.fire('Copiado','','success');
        }).catch(function(err) {
            console.error("Error al copiar al portapapeles: ", err);
        });
    }

    function toWebElement(wb)
    {
        var text = document.getElementById(wb).value;
        if(!text.includes('driver'))
        {
            textoWE = "driver.find_element_by_xpath(\""+text+"\")";
            document.getElementById(wb).value = textoWE;
        }
    }

    function deleteHistorico()
    {
        Swal.fire({
            title: 'Estás segur@?',
            text: "Se eliminará el historial de Xpaths",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#3085d6',
            cancelButtonColor: '#d33',
            confirmButtonText: 'Si, Eliminar!',
            cancelButtonText: 'Cancelar'
          }).then((result) => {
            if (result.isConfirmed) 
            {
                chrome.storage.local.set({ "historicoXpath": '' }, function() 
                {
                    document.getElementById('textoArea').value = '';
                }); 
            }
          })
    }

    var hakamsg = "Creado en www.hakalab.com\n##   ##  #######  ##   ##  #######  ##       #######  #######\n##   ##       ##  ##  ##        ##  ##            ##       ##\n#######  #######  #####    #######  ##       #######  ######\n##   ##  ##   ##  ##  ##   ##   ##  ##   ##  ##   ##  ##   ##\n##   ##  ##   ##  ##   ##  ##   ##  #######  ##   ##  #######\n";

    function downloadHistorico()
    {
        var hist = document.getElementById('textoArea').value;
        hist = hist + "\n"+hakamsg
        var enlace = document.createElement('a');
        enlace.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(hist);
        enlace.download = 'historicoXpaths.txt';
        enlace.style.display = 'none';
        document.body.appendChild(enlace);
        enlace.click();
        document.body.removeChild(enlace);
    }

    function mensajeHaka()
    {
        Swal.fire(
            'Somos Haka Lab',
            'Visitanos en www.hakalab.com',
            'info'
          )
    }

  
       
