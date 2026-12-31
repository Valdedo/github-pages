// Las lecciones de Javi (31/12/2026; Andrés: «si nadie le pregunta nada, que salga un cuadro de diálogo pequeño contándole algo de historia…
// como cada X tiempo, como un easter egg»). Aquí están las frases y cuándo toca una; el bocadillo, en `asis.js`.
// Lo de Boal, Villayón y la zona se miró en internet ese día; lo demás son datos conocidos, sin mirar uno a uno (`claude/javi-lecciones.md`, en el proyecto).
// Para añadir una: corta (hasta 170 letras), con la gracia al final, y mirada antes. Si hay dudas entre historiadores, no va.

/* La primera de todas, en cada aparato */
const PRIMERA='El 19 de marzo de 1809 entraron en Boal los de Napoleón, creyendo que había una fábrica de armas. ¿Y dónde acamparon? En Llaviada. Donde la tienda.';

/* De aquí al lado */
const ZONA=[PRIMERA,
'En 1895 los herreros de Boal destrozaron las máquinas de hacer tachuelas que un empresario estaba montando en Armal. Veían lo que venía.',
'En el siglo XVIII las fraguas de Boal, Taramundi y Castropol no paraban de hacer clavos. El gran cliente era el astillero de Ferrol.',
'Los clavos que vendéis por cajas, en Boal se hacían uno a uno. Las últimas fraguas aguantaron hasta mediados del siglo XX.',
'A mediados del siglo XVIII había en Boal 42 molinos, 8 mazos de estirar hierro y 4 batanes. Todo con la fuerza del agua.',
'La capital de aquí fue Armal, no Boal. Allí estuvieron la cárcel y la picota hasta mediados del siglo XIX.',
'Entre 1911 y 1958 se hicieron 21 escuelas en el concejo de Boal. De 18 lo pagaron todo los que habían emigrado a Cuba.',
'Entre 1881 y 1931 se marcharon a Cuba más de 2.500 vecinos de Boal. Una de las razones: cada vez se vendían menos los clavos hechos a mano.',
'En 1930 vivían en Boal 7.365 personas. Nunca hubo tantas, ni antes ni después.',
'En la sierra de Penouta hubo una mina de wolframio. Abrió en 1951, cerró en 1961 y llegaron a trabajar en ella 254 personas.',
'En la sierra de Penouta hay contados 72 túmulos. O sea, tumbas de hace miles de años. Apuntadlo, que cae en el examen.',
'En la Cova del Demo, cerca de Froseira, hay figuras humanas pintadas en la roca hace más de 3.000 años.',
'En el castro de Pendia, en Boal, ya tenían sauna. Hace dos mil años, y sin mampara.',
'El primero que describió el castro de Coaña, en el siglo XIX, no era de Coaña. Era de Prelo: Pedro Canel Acevedo.',
'Villa Anita, en Boal, es de 1926. La mandó hacer un vecino que había emigrado a Cuba.',
'La presa de Doiras es de 1934 y mide unos 90 metros de alto. Echad cuentas de los sacos de cemento.',
'Para hacer la presa de Salime montaron un teleférico desde la costa. Treinta y siete kilómetros de cable para subir los materiales.',
'Boal fue Pueblo Ejemplar de Asturias en 2014. El premio fue para las asociaciones de vecinos.',
'Villayón fue parte de Navia hasta 1868. Se hizo concejo aparte en plena revolución.',
'En 1926 dos campesinos de Carrió, en Villayón, encontraron una pizarra escrita hace más de mil años. Habla de un esclavo que se llamaba Auriolo.',
'Por el castro de Illaso, en Villayón, anduvieron los romanos buscando oro.',
'El castro de Chao Samartín, en Grandas, se fundó hacia el 800 antes de Cristo. Lo tiró un terremoto en el siglo II.',
'El río Navia lleva nombre de diosa. De una de antes de los romanos.',
'Las cuevas de Andina, en El Franco, no las hizo solo el agua. Buena parte es una mina de oro romana.',
'El maíz lo trajo a Asturias un gobernador de La Florida que era de Tapia, Méndez de Cancio. Venía en arcas, a principios del siglo XVII.',
'Severo Ochoa, el del Nobel de Medicina de 1959, nació en Luarca. Y allí está enterrado.',
'Corín Tellado, la que escribió miles de novelas de amor, era de Viavélez.',
'El museo de Grandas empezó en 1984 con las cosas que había ido guardando un solo hombre: Pepe el Ferreiro.',
'Entre 1850 y 1930 se marcharon de Asturias unos 350.000 jóvenes. La mayoría, a América.'];

/* Asturias */
const ASTURIAS=[
'Casa Fonso y la Seat nacieron el mismo año: 1950.',
'Oviedo fue capital de un reino unos 750 años antes de que Madrid lo fuera de nada.',
'El Camino de Santiago más antiguo es el Primitivo. Sale de Oviedo y pasa por Grandas de Salime.',
'Lo de Covadonga fue hacia el año 722. Y la corte no la pusieron en Oviedo, sino en Cangas de Onís.',
'El tren de Langreo a Gijón, de 1852, fue el tercero de la península.',
'Un hórreo de los de antes va encajado, sin clavos. Se podía desmontar y llevárselo a otro sitio.',
'Las piedras planas de encima de los pegoyos se llaman muelas. Están ahí para que no suban los ratones.'];

/* De lo que hay en la tienda */
const TIENDA=[
'El cemento Portland no es de Portland. Lo llamaron así en 1824 porque, ya seco, se parecía a la piedra de esa isla inglesa.',
'Uno de los que inventaron el hormigón armado fue un jardinero. Monier, en 1867, y lo que quería era que no se le rompieran las macetas.',
'La cúpula del Panteón de Roma es de hormigón, tiene unos 1.900 años y no lleva ni una varilla.',
'Los romanos echaban ceniza de volcán al hormigón. Hay muelles suyos que llevan dos mil años metidos en el mar.',
'Los ladrillos más antiguos que se conocen tienen más de 9.000 años. Eran de barro secado al sol.',
'Lo de que las tejas se hacían en el muslo es un cuento. Se hacían con un molde de madera.',
'Los romanos ya ponían un sello en los ladrillos y en las tejas, con el nombre del que los hacía. Como las marcas de ahora.',
'El tornillo tiene más de dos mil años. El destornillador no aparece hasta el siglo XV.',
'Antes cada taller hacía los tornillos a su manera. El primero que quiso ponerles a todos la misma rosca fue un inglés, Whitworth, en 1841.',
'La cabeza de estrella la hizo famosa Henry Phillips en los años treinta. La usaron primero para montar Cadillacs.',
'El taco de plástico es de 1958. Lo inventó un alemán que se llamaba Artur Fischer. Sí, el de la caja.',
'Las placas de yeso con cartón no son de ahora. Las patentó un americano en 1894.',
'El flexómetro lo patentó un americano en 1868. Y desde entonces nadie sabe dónde lo dejó.',
'El WD-40 se llama así porque les salió a la que hacía cuarenta.',
'En España el metro es ley desde 1849. Y seguimos pidiendo los tubos por pulgadas.',
'El metro salió de la Revolución francesa: es la diezmillonésima parte de lo que hay del polo al ecuador.',
'Albañil, azulejo, adobe y tabique son palabras árabes. Media obra la hacemos en árabe.',
'El símbolo del plomo es Pb, de «plumbum». Por eso en América al fontanero lo llaman plomero.',
'En Egipto ya había tuberías de cobre hace más de 4.000 años. Las encontraron en un templo.',
'El nivel de burbuja lo inventó un francés hacia 1661. Antes, a plomada y buen ojo.',
'La primera cisterna de váter se la hizo a la reina de Inglaterra un ahijado suyo, en 1596.',
'Roca, los de los váteres, empezaron en 1917 en Gavà haciendo radiadores.',
'El acero inoxidable salió en 1913 en Sheffield, cuando buscaban un acero mejor para los cañones de los fusiles.',
'El alambre de espino es de 1874. Lo patentaron para que no se escapara el ganado en el Oeste.',
'Los chinos ya usaban carretilla hace casi 2.000 años. En Europa no se ve hasta la Edad Media.',
'Dunlop, el de los neumáticos, era veterinario. El primero lo hizo para el triciclo de su hijo.',
'La patata llegó de América en el siglo XVI. Aquí tardamos casi dos siglos en fiarnos de ella.'];

/* De clase */
const CLASE=[
'El acueducto de Segovia no lleva ni una gota de mortero. Piedra sobre piedra, y ahí sigue.',
'A los que hicieron las pirámides les pagaban con pan y cerveza. Y esclavos, lo que se dice esclavos, no eran.',
'La Gran Pirámide fue lo más alto del mundo durante unos 3.800 años. Eso sí que es aguantar un récord.',
'Cleopatra vivió más cerca de la llegada a la Luna que de cuando se hizo la Gran Pirámide.',
'Cuando se levantaba la Gran Pirámide todavía quedaban mamuts, en una isla del Ártico.',
'La Torre Eiffel la hicieron para veinte años. Luego la iban a desmontar.',
'Los vikingos no llevaban cuernos en el casco. Eso es cosa de las óperas del siglo XIX.',
'Napoleón no era tan bajito. Medía más o menos 1,68, lo normal en su época.',
'La Muralla china no se ve desde la Luna. Lo siento.',
'En Oxford ya daban clase dos siglos antes de que los aztecas fundaran su capital.',
'La guerra más corta fue la de Zanzíbar, en 1896. Duró unos cuarenta minutos, menos que una clase mía.',
'Salieron unos 240 a dar la vuelta al mundo con Magallanes. Con Elcano, en la única nave que la acabó, volvieron 18.',
'En octubre de 1582 faltan diez días. Se acostaron el día 4 y se levantaron el 15.',
'El año cero no existió. Del 1 antes de Cristo se pasa al 1 después.',
'La palabra salario viene de sal. Ahí lo dejo.',
'El martes es por Marte y el viernes, por Venus. El lunes es por la Luna, y por eso cuesta tanto.'];

/* Las que tienen su día */
const DIAS={
'01-01':'Tal día como hoy, en 2002, empezamos a pagar con euros. A 166,386 pesetas cada uno, por si alguien sigue echando la cuenta.',
'01-02':'Tal día como hoy, en 1492, se entregó Granada. Siete meses después salía Colón de Palos.',
'01-05':'Tal día como hoy, en 1744, nació Jovellanos en Gijón. Fue a morir a Puerto de Vega, escapando de los franceses.',
'03-19':'Tal día como hoy, en 1809, entraron en Boal los de Napoleón y acamparon en Llaviada. Si hubiera estado la tienda, se la vacían.',
'04-12':'Tal día como hoy, en 1961, Gagarin fue el primero en salir al espacio. Tardó 108 minutos en ir y volver.',
'04-15':'Tal día como hoy, en 1912, se hundió el Titanic. Llevaba botes para la mitad de la gente.',
'04-23':'Cervantes no murió un 23 de abril. Murió el 22; el 23 lo enterraron.',
'05-02':'Tal día como hoy, en 1808, se levantó Madrid contra los franceses. En Asturias tardamos tres semanas en declararles la guerra.',
'05-09':'Tal día como hoy, en 1950, se fundó la Seat. El mismo año que Casa Fonso.',
'05-25':'Tal día como hoy, en 1808, Asturias le declaró la guerra a Napoleón. Ella sola.',
'07-14':'Tal día como hoy, en 1789, tomaron la Bastilla. Dentro había siete presos.',
'07-20':'Tal día como hoy, en 1969, llegamos a la Luna. En España, cuando Armstrong la pisó, ya era de madrugada del día 21.',
'08-03':'Tal día como hoy, en 1492, salió Colón de Palos. No sabía ni a dónde iba, ni luego dónde había estado.',
'09-06':'Tal día como hoy, en 1522, volvió Elcano de dar la vuelta al mundo. Tres años, y sin el móvil.',
'09-24':'Hoy cumplen años dos de aquí al lado: Campoamor, de Navia, y Severo Ochoa, de Luarca. Los dos nacieron un 24 de septiembre.',
'10-21':'Tal día como hoy, en 1824, se patentó el cemento Portland. Felicidades al palé.',
'11-09':'Tal día como hoy, en 1989, cayó el muro de Berlín. Lo tiraron a mazazos, que para eso están.',
'11-27':'Por estos días, en 1811, murió Jovellanos en Puerto de Vega, escapando de los franceses.',
'12-22':'La Lotería de Navidad es de 1812. El primer sorteo fue en Cádiz.',
'12-24':'La Nochebuena de 1914 hubo soldados de los dos bandos que salieron de las trincheras a cantar juntos.',
'12-31':'Las uvas no se inventaron en 1909, como dicen. Los periódicos de Madrid ya hablaban de ellas en 1897.'};
export const TODAS=[...ZONA,...ASTURIAS,...TIENDA,...CLASE],LAS_DE_DIA=DIAS;

/* Cuando nadie le hace caso (Andrés, 31/12/2026: «que diga que se va a dormir a las pacas de paja»). */
const PACAS=['Bueno, pues me voy a echar un rato a las pacas de paja. Si me necesitas, tócame.','Veo que no hago falta. Me voy a descansar a las pacas de paja.','Voy a cerrar los ojos un poco en las pacas de paja, que luego tengo clase.','Con este silencio se duerme cualquiera. Estoy en las pacas de paja.'],
 JEFE='Me echo un rato en las pacas de paja. No me lo descuentes, jefe.',TIENDITA='Me echo un rato en las pacas de paja. Si pregunta Andrés, estoy colocando.';
let ultima='';export const alasPacas=jefe=>{const L=[...PACAS,jefe?JEFE:TIENDITA].filter(x=>x!==ultima);return ultima=L[Math.floor(Math.random()*L.length)]};

/* ── Cuándo ── */
/* Una vez cada vez que se abre la app, si en Hoy no se toca nada durante un rato (Andrés, 31/12/2026). Pidió unos 30 segundos; son 20 porque
   muchos móviles apagan la pantalla a los 30. Volver a ella después de tenerla un rato tapada también es abrirla */
export const CALLADO=20;const RATO=10*6e4;
const K='cf27javi',lee=()=>{try{return JSON.parse(localStorage.getItem(K))||{}}catch{return{}}},guarda=o=>{try{localStorage.setItem(K,JSON.stringify(o))}catch{/* sin guardar: no pasa nada */}};
const dos=n=>String(n).padStart(2,'0'),clave=t=>{let h=5381;for(const c of t)h=(h*33^c.codePointAt(0))>>>0;return h.toString(36)};
/* `/?javi=3`: cada tres segundos y sin tope, para verlas */
const prueba=()=>Number(new URLSearchParams(location.search).get('javi'))||0;
let dicha=false,echado=false,tapada=0;
export const vuelve=(oculta,ahora=Date.now())=>{if(oculta)tapada=ahora;else if(tapada&&ahora-tapada>RATO){dicha=echado=false;tapada=0}};
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>vuelve(document.hidden));
export const callado=()=>prueba()||CALLADO,yaHablo=()=>{dicha=true};
/* Lo de irse a las pacas también lo dice una vez cada vez que se abre; dormirse, siempre */
export const seEcha=()=>!lee().no&&!echado,yaEchado=()=>{echado=true};
export const quiereSabias=()=>!lee().no;
export const ponSabias=si=>guarda({...lee(),no:!si});
export const toca=()=>!lee().no&&(!!prueba()||!dicha);
/* La que toca: la primera de todas, luego la del día si la hay, y si no una que no haya dicho. Dichas todas, vuelve a empezar */
export function siguiente(d=new Date()){dicha=true;const o=lee(),hoy=`${d.getFullYear()}-${dos(d.getMonth()+1)}-${dos(d.getDate())}`,del=DIAS[hoy.slice(5)];let v=new Set(o.v||[]),t;
  if(!v.size)t=PRIMERA;else if(del&&o.f!==hoy){t=del;o.f=hoy}
  else{let L=TODAS.filter(x=>!v.has(clave(x)));if(!L.length){const u=o.v[o.v.length-1];v=new Set();L=TODAS.filter(x=>clave(x)!==u)}
    /* Una de cada dos, de la zona o de la tienda: es lo que más gracia tiene */
    const c=L.filter(x=>ZONA.includes(x)||TIENDA.includes(x)),M=c.length&&Math.random()<.5?c:L;t=M[Math.floor(Math.random()*M.length)]}
  if(t!==del)v.add(clave(t));guarda({v:[...v],f:o.f});return t}
