// Lo escrito, como se dice: «6,75 €» es «6 euros con 75» y un codo de «½″» es «de media». Sin esto la voz lee «seis coma setenta y cinco».
const FR={'½':'media','¼':'cuarto','¾':'tres cuartos','⅜':'tres octavos','⅛':'un octavo','⅝':'cinco octavos','⅞':'siete octavos'};
const UN={kg:['kilo','kilos'],mm:['milímetro','milímetros'],cm:['centímetro','centímetros'],m:['metro','metros'],'m²':['metro cuadrado','metros cuadrados'],l:['litro','litros'],g:['gramo','gramos'],ud:['unidad','unidades'],uds:['unidad','unidades']};
const num=t=>t.replace(/\.(?=\d{3}(\D|$))/g,'');
function euros(e,c){e=num(e);if(!c||/^0+$/.test(c))return`${e} ${e==='1'?'euro':'euros'}`;
  if(+e===0){const v=+('0.'+c)*100,x=String(Math.round(v*10)/10).replace('.',',');return`${x} ${x==='1'?'céntimo':'céntimos'}`}
  if(c.length>2)return`${e} coma ${c} euros`;c=c.padEnd(2,'0');return`${e} ${e==='1'?'euro':'euros'} con ${c[0]==='0'?`${+c} ${c==='01'?'céntimo':'céntimos'}`:c}`}
export const hablado=t=>String(t||'')
  .replace(/(\d[\d.]*)(?:,(\d+))?\s*€/g,(_,e,c)=>euros(e,c))
  .replace(/≈\s*/g,'unos ').replace(/\bN\.?º\s*/gi,'número ').replace(/Ø\s*(\d)/g,'de $1')
  .replace(/(\d)\s*[x×]\s*(?=\d)/gi,'$1 por ').replace(/\s*×\s*/g,' por ')
  .replace(/\b1\/2(?=\s|["″”]|[.,;)]|$)/g,'½').replace(/\b3\/4(?=\s|["″”]|[.,;)]|$)/g,'¾').replace(/\b1\/4(?=\s|["″”]|[.,;)]|$)/g,'¼').replace(/\b3\/8(?=\s|["″”]|[.,;)]|$)/g,'⅜')
  .replace(/(\d+)\s*([½¼¾⅜⅛⅝⅞])\s*["″”]?/g,(_,n,f)=>`${n==='1'?'una':n} y ${FR[f]}`).replace(/([½¼¾⅜⅛⅝⅞])\s*["″”]?/g,(_,f)=>FR[f]).replace(/(\d)\s*["″”]/g,'$1 pulgadas')
  .replace(/(\d+(?:,\d+)?)\s?(kg|mm|cm|m²|uds?|m|l|g)(?![\wáéíóúñ²])/gi,(m,n,u)=>{const x=UN[u.toLowerCase()];return x?`${n} ${x[n==='1'?0:1]}`:m})
  .replace(/\b(\d{1,2}):(\d\d)\b/g,(_,h,m)=>`${+h}${m==='00'?'':m==='30'?' y media':m==='15'?' y cuarto':' y '+ +m}`)
  .replace(/\s*·\s*/g,', ').replace(/\*+|_{2,}|[«»]/g,'').replace(/\s{2,}/g,' ').trim();
/* En trozos, para que empiece a sonar cuanto antes: la primera frase va sola si no es una miga */
export function trozos(t,min=45,max=320){const F=t.match(/[^.!?…]+(?:[.!?…]+(?=\s|$)|$|[.!?…]+)/g)||[t],o=[];let a='';
  for(const f of F){if(a&&(a.length>=min&&!/\d[.]$/.test(a)&&/[.!?…]\s*$/.test(a)||a.length+f.length>max)){o.push(a.trim());a=''}a+=f}if(a.trim())o.push(a.trim());return o}
/* «Nada más, gracias»: se acaba la conversación sin preguntarle a la IA */
export const seAcaba=t=>/^(no|vale|bueno|ok|pues|y)?[\s,.]*(nada|nada m[aá]s|eso es todo|ya est[aá]( todo)?|muchas gracias|gracias|adi[oó]s|hasta luego|hasta ma[nñ]ana|d[eé]jalo( ya)?|para( ya)?)([\s,.]*(gracias|muchas gracias|adi[oó]s|hasta luego|nada m[aá]s))?[\s.!]*$/i.test(String(t||'').trim());
