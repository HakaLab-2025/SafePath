function isCssLocator(s) { return /^css=/.test(s || ""); }
function normLocator(s) { return isCssLocator(s) ? s.slice(4) : s; }
function niceNameFromCss(css) {
  // nombre básico a partir del selector
  const tag = (css.match(/^[a-z]+/i) || ["el"])[0].toLowerCase();
  const cls = (css.match(/\.[a-z0-9_-]+/ig) || []).map(s => s.slice(1)).slice(0,1).join("_");
  return (tag + (cls ? "_" + cls : "")).replace(/[^a-z0-9_]/ig, "_");
}


export function activarPOM() {
    let activate = document.getElementById('pom_switch');
    if (activate.checked) {
        document.getElementById('textoArea_POM').style = 'display:block; height: 165px;';
        document.getElementById('POM_Label').style = 'display:block';
        document.getElementById('Historico_Label').style = 'display:none';
        document.getElementById('textoArea').style = 'display:none; height: 165px;';
    }
    else {
        document.getElementById('Historico_Label').style = 'display:block';
        document.getElementById('textoArea').style = 'display:block; height: 165px; ';
        document.getElementById('POM_Label').style = 'display:none';
        document.getElementById('textoArea_POM').style = 'display:none; height: 165px;';
    }
}

export function add_to_pm(xpathCopiado) 
{
    if(window.statusHaka === '1')
    {
        chrome.storage.local.get("lenguajeSelect", function (result) {
            try {
                const lenguaje = result.lenguajeSelect.toLowerCase();
                console.log("estado: "+window.statusHaka);
                if (lenguaje === 'python') 
                {
                    python_pom(xpathCopiado);
                }else if(lenguaje === 'java')
                {
                    java_pom(xpathCopiado);
                }else if(lenguaje === 'c#')
                {
                    c_sharp_pom(xpathCopiado);
                }else if(lenguaje === 'javascript')
                {
                    js_pom(xpathCopiado);
                }
            } catch (error) {
                console.info('Error al intentar obener el web element:', error);
            }
        });
    }else{console.log('version no resigtrada, no guarda POM');}
}

function python_pom(locator) {
  chrome.storage.local.get("POM", function (result) {
    const isCss = isCssLocator(locator);
    const loc = normLocator(locator);
    const name = isCss ? niceNameFromCss(loc) : extraerNombreElemento(locator);
    const name2 = isCss ? "" : (extraerNombreComplementario(locator) || "");
    const line = `  ${name}${name2 ? "_" + name2 : ""} = (By.${isCss ? "CSS_SELECTOR" : "XPATH"}, "${loc}")\n`;
    const out = (result.POM || "") + line;
    chrome.storage.local.set({ 'POM': out });
    document.getElementById('textoArea_POM').value = out;
  });
}

function java_pom(locator) {
  chrome.storage.local.get("POM", function (result) {
    const isCss = isCssLocator(locator);
    const loc = normLocator(locator);
    const name = (isCss ? niceNameFromCss(loc) : extraerNombreElemento(locator)) || "element";
    const name2 = isCss ? "" : (extraerNombreComplementario(locator) || "");
    const line = `  public static By ${name}${name2 ? "_" + name2 : ""} = By.${isCss ? "cssSelector" : "xpath"}("${loc}");\n`;
    const out = (result.POM || "") + line;
    chrome.storage.local.set({ 'POM': out });
    document.getElementById('textoArea_POM').value = out;
  });
}

function c_sharp_pom(locator) {
  chrome.storage.local.get("POM", function (result) {
    const isCss = isCssLocator(locator);
    const loc = normLocator(locator);
    const name = (isCss ? niceNameFromCss(loc) : extraerNombreElemento(locator)) || "Element";
    const name2 = isCss ? "" : (extraerNombreComplementario(locator) || "");
    const line = `  public IWebElement ${name}${name2 ? "_" + name2 : ""} => _driver.FindElement(By.${isCss ? "CssSelector" : "XPath"}("${loc}"));\n`;
    const out = (result.POM || "") + line;
    chrome.storage.local.set({ 'POM': out });
    document.getElementById('textoArea_POM').value = out;
  });
}

function js_pom(locator) {
  chrome.storage.local.get("POM", function (result) {
    const isCss = isCssLocator(locator);
    const loc = normLocator(locator);
    const name = (isCss ? niceNameFromCss(loc) : extraerNombreElemento(locator)) || "element";
    const name2 = isCss ? "" : (extraerNombreComplementario(locator) || "");
    const line = `  ${name}${name2 ? "_" + name2 : ""} = By.${isCss ? "css" : "xpath"}("${loc}");\n`;
    const out = (result.POM || "") + line;
    chrome.storage.local.set({ 'POM': out });
    document.getElementById('textoArea_POM').value = out;
  });
}


function extraerNombreElemento(xpath) 
{
    var regex = /\/\/(\w+)/;
    var resultado = xpath.match(regex);
    return resultado ? resultado[1] : null;
}

function extraerNombreComplementario(xpath) 
{
    // Usar una expresión regular para coincidir con el texto entre comillas simples
    let regex = /'([^']*)'/;
    let resultado = xpath.match(regex);
    // Si hay una coincidencia, devolverá el primer grupo de captura
    return resultado ? resultado[1].trim().replace(/\s+/g, '') : null;
}
