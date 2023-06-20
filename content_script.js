/*
JS para acciones no permitidas directamente en el background de la extensión. Cualquier JS adicional
que requiera listeners no permitidos por chrome en la extensión (por ejemplo) deben ir aqui.
*/
document.addEventListener('mousedown', function (event) 
{
    if (event.button === 2) //Aplica solo para clicks derechos en windows y clicks con dos dedos en mac.
    {
        //Versión local - 
        var elementoWeb = event.target;
        var elementoWebPadre = elementoWeb.parentNode
        //Versión API - 
        var elementoforApi = elementoWeb.outerHTML;
        var elementoforApiParent = elementoWeb.parentNode.outerHTML;

        //crea el objeto con los atributos del elemento clickeado, esta prioridad define como se revisa posteriormente para crear el xpath
        var elementInfo = {
            id: elementoWeb.id,
            name: elementoWeb.name,
            texto: elementoWeb.textContent,
            title: elementoWeb.title,
            for: elementoWeb.for,
            alt: elementoWeb.alt,
            class: elementoWeb.className,
            url: elementoWeb.url,
            role: elementoWeb.role,
            tipo: elementoWeb.tagName.toLowerCase() //indica si es div, h5, img, etc..
        };

        //crea un segundo objeto para identificar al padre, en caso de mejoras en la busqueda desde el padre incluir aquí los tags
        var elementParentInfo = {
            id: elementoWebPadre.id,
            name: elementoWebPadre.name,
            for: elementoWebPadre.for,
            texto: elementoWebPadre.textContent,
            tipo: elementoWebPadre.tagName.toLowerCase(),
        }

        // Convertir la información en una cadena JSON - para local
        var elementInfoString = JSON.stringify(elementInfo);
        var elementParentInfoString = JSON.stringify(elementParentInfo);

        // guarda los datos del elemento en el local storage de chrome
        
        localStorage.setItem('elementoWeb', elementInfoString);
        localStorage.setItem('elementoWebPadre', elementParentInfoString);

        localStorage.setItem('elementAll', elementoforApi);
        localStorage.setItem('elementAllParent', elementoforApiParent);
    }
});

