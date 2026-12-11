/**
 * Prije prvog crtanja: na prvom posjetu početnoj u sesiji najavi uvod metom `pokret-uvod`,
 * pa CSS drži junaka skrivenog dok Pokret ne doda `pokret-go`. Meta u <head>, ne atribut na
 * <html>, jer React pri hidraciji uspoređuje atribute. Ako se Pokret ne javi za 3 s, junak se pokaže.
 */
export const PRIJE_CRTANJA = `(function(){try{if(matchMedia("(prefers-reduced-motion: reduce)").matches||location.pathname!=="/"||sessionStorage.getItem("vrapce-uvod"))return;sessionStorage.setItem("vrapce-uvod","1");var m=function(n){var e=document.createElement("meta");e.name=n;document.head.appendChild(e)};m("pokret-uvod");setTimeout(function(){if(!document.head.querySelector('meta[name="pokret-go"]'))m("pokret-go")},3000)}catch(e){}})()`;
