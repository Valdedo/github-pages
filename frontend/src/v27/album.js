// Álbum de pegatinas: cada sorpresa y cada fiesta se pega la primera vez que sale. Y cuándo toca cada una.
import { html, S, pon, Cab, Seccion, momento } from './nucleo.js';
import { arranque, conArranque, SORPRESAS } from './pegatinas.js';
const L=[['Al abrir la app',[['normal','El camión de siempre'],['carga','Se cae la carga'],['grua','La grúa'],['pala','La pala'],['carretilla','La carretilla'],['pintor','El pintor'],['orbayu','El orbayu']]],
 ['En fechas señaladas',[['otono','Otoño'],['halloween','Halloween'],['navidad','Navidad'],['nochevieja','Nochevieja'],['reyes','Reyes'],['antroxu','Antroxu'],['sanjuan','San Juan'],['asturias','Día de Asturias'],['cumple','Cumpleaños'],['aniversario','Aniversario']]],
 ['Trabajando',[['m-firmado','Firmado'],['m-oro','Firmado de oro'],['m-entregado','Entregado'],['m-foto','Entregado con foto'],['m-avion','Copia mandada'],['m-impreso','Copia impresa']]]];
const TODAS=L.flatMap(x=>x[1].map(y=>y[0]));
export const pega=k=>{if(TODAS.includes(k)&&!S.album?.[k])pon(s=>{(s.album=s.album||{})[k]=1})};
const TXT={'m-firmado':['firmado',{t:'Firmado',d:'Así sale al firmar un albarán'}],'m-oro':['firmado',{t:'¡De oro!',d:'Sale en una de cada diez firmas',oro:true}],'m-entregado':['entregado',{t:'Entregado',d:'Así sale al firmar una entrega'}],'m-foto':['foto',{t:'Entregado',d:'Cuando no está el cliente',img:'/v27/camion.svg'}],'m-avion':['avion',{t:'Copia mandada',d:'Por WhatsApp o por correo'}],'m-impreso':['impreso',{t:'Recoge la copia',d:'Cuando se imprime'}]};
export const ver=k=>{if(TXT[k]){momento(TXT[k][0],TXT[k][1],4200);pega(k)}else arranque({q:k,fin:pega})};
/* Al abrir: la animación que toque hoy */
export const alAbrir=()=>{let ya=false;try{ya=sessionStorage.getItem('cfArrancado27')==='1';sessionStorage.setItem('cfArrancado27','1')}catch{}if(!ya&&conArranque())arranque({fin:pega})};
/* Cinco toques seguidos en el logotipo: una sorpresa que no hayas visto */
let toques=[];export const logoTocado=()=>{const a=Date.now();toques=[...toques.filter(t=>a-t<2600),a];if(toques.length<5)return;toques=[];const q=SORPRESAS.filter(k=>!S.album?.[k]),de=q.length?q:SORPRESAS;arranque({q:de[Math.floor(Math.random()*de.length)],fin:pega})};
export function Album(){const A=S.album||{},n=TODAS.filter(k=>A[k]).length;return html`<${Cab} atras="Más" padre="mas" t="Álbum de pegatinas" sub=${`${n} de ${TODAS.length} pegadas`}/><div class="pag main"><div class="cuerpo"><p class="nota">Cada una se pega sola la primera vez que te sale. Toca cualquiera para volver a verla.</p>${L.map(([t,I])=>html`<${Seccion} t=${t} n=${`${I.filter(([k])=>A[k]).length} de ${I.length}`}><div class="album">${I.map(([k,m])=>html`<button class=${A[k]?'':'no'} onClick=${()=>ver(k)}><span class="cr"><img src=${`/v27/album/${k}.webp`} alt="" loading="lazy"/></span>${m}</button>`)}</div><//>`)}</div></div>`}
