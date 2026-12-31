# Casa Fonso · app interna — instrucciones para trabajar en este repo

Léelo entero antes de tocar nada. Es la memoria común entre sesiones.

## Qué es y quién la usa
App web interna de **Casa Fonso** (materiales de construcción, Boal/Villayón, Asturias; dueño: Andrés).
Gestiona: albaranes de proveedor (lectura con IA, precios, etiquetas, listín, TreyFACT),
firma de albaranes de venta, reparto, turnos, reparaciones, pedidos a proveedor para clientes,
consulta de precios, catálogo, órdenes de carga, avisos push y copias en Drive.

Usuarios (poco técnicos — todo debe entenderse sin explicación):
- **Andrés** — encargado/dueño, rol `admin`.
- **Patricia** — caja/oficina, rol `tienda` (usa mucho el **ordenador**).
- **Oscar** — tienda, rol `tienda`.
- **Melchor** — camionero, rol `reparto` (solo móvil, a menudo sin cobertura).
- **Manolo** — tío de Andrés, dueño que se está retirando, rol `consulta`: solo **ver** tarifas y vencimientos,
  sin cambiar nada (vista propia `ConsultaShell` en `App.tsx` + `pages/ConsultaInicio.tsx`, estilos en `pages/consulta.css`).
  Backend: lista blanca `_CONSULTA` en `main.py` (GET de tarifas y vencimientos, y «volver a leer» la tarifa);
  `puede_ver` en `api/tarifas.py` y `api/vencimientos.py` (admin y consulta); los ajustes de vencimientos, solo admin.
  Sin avisos push por ahora. Su código lo pone Andrés desde «Códigos».
  **No ve la tarifa de piensos** (Andrés, 20/10/2026): `"ocultar_a": ("consulta",)` en `TARIFAS` → `ts.oculta()`; la lista
  (`resumen(rol=…)`) no la trae y `_prov` da 404, así que tampoco sale en su búsqueda. Para ocultarle otra, lo mismo.

## Reglas de la casa
1. **Móvil y ordenador van a la par.** En la oficina se usa mucho el ordenador: todo tiene que estar
   igual de cuidado, rápido y fácil en escritorio (1280 px y más) que en móvil (390 px y 320 px).
   Cada cambio se prueba en los dos tamaños antes de publicar.
2. **Lo nuevo va primero «En pruebas»**: solo visible con el código de Andrés (rol admin; grupo
   «En pruebas» del menú en `App.tsx`, rutas protegidas). Se pasa al resto cuando Andrés lo aprueba.
3. **Textos en español sencillo**, sin jerga técnica ni mensajes en inglés. Errores que digan qué hacer.
4. **Sin cobertura**: firmas y cargas funcionan offline (colas en `lib/offline.ts` y
   `lib/offlineCargas.ts`, service worker `public/sw.js`). No romper eso; nada se pierde en silencio.
5. **Repo público**: nunca secretos en el código ni en commits (claves, códigos de acceso,
   MAIL_RELAY_KEY). Viven solo en variables de entorno de Railway.
6. **Seguridad por rol en el backend**, no solo ocultando botones (middleware en `backend/app/main.py`;
   reparto tiene lista blanca `_REPARTO_FIRMAS`; `solo_encargado` en `app/api/turnos.py`).
7. Dar opinión sincera a Andrés; no decir a todo que sí. Respuestas breves y en español.

## Estilo visual
- Marca: verdes `#2FAE66` / `#1F5A3A` / `#123A26`, grafito `#1A1A1A`, fondo `#F2F4F0`;
  fuentes Oswald (títulos) y Montserrat. Tokens en `frontend/src/theme.css`.
- Lema siempre «Materiales de construcción».
- **Dibujos estilo «pegatina»**: vector plano a dos tonos, sin contornos, borde blanco recortado y
  sombra suave (`components/Pegatinas.tsx`: `Ilustracion`, `Sello`, `CamionPegatina`, `Vacio`,
  `AccesoPegatina`). Solo para momentos (firmar, vacíos, avisos buenos, sin cobertura, reparto,
  accesos rápidos de Inicio), **nunca** en iconos de botones o menús (ahí: lucide-react).
- Camión de la marca: cabina blanca, franjas verdes en diagonal, grúa roja, logo en la puerta
  (`components/camionCuerpo.ts`). Animación de arranque en móvil: `components/CabeceraPegatina.tsx`.
- Sorpresas del arranque (todos los usuarios desde el 10/10/2026): `components/sorpresas.ts` (elección y animaciones), motor común en
  `components/pegatinaMotor.ts` (`montar` expone `ponLogo`, `pelar`, `ponCamion`), piezas de dibujo en
  `components/sorpresasEscena.ts` (generado con `tools/sorpresas-escena.py`) y `huevoCarga.ts`. Hay seis: carga (se cae el palé),
  grúa (la pluma telescópica coge el logo por la esquina), pala (tiembla, el logo cae y lo tapa de arena; cazo grande),
  carretilla (mástil telescópico lo descuelga), pintor (lo tapa a rodillo, «Recién pintado») y orbayu (llueve, sopla y se
  lo lleva el viento). Andrés ve primero las no vistas, una por apertura (`cfSorpresasVistas` en localStorage); luego, y para los demás siempre, 1 de cada 10 al azar.
  Para ver una: abrir con `?sorpresa=<nombre>`. Todas salen por la derecha.
- Fiestas del arranque (todos los usuarios desde el 10/10/2026; `components/fiestas.ts`, piezas en `fiestasEscena.ts`): la animación normal
  vestida para la fecha, ~7 s: intro con fondo propio → llega el camión decorado y espera parado (`completa(t, parado)` del motor)
  → momento especial → despegue normal → pegatina final. Fechas en `fiestaDe()`: otoño (22 sep–20 dic), Halloween (31 oct),
  Navidad (20–30 dic), Nochevieja (31 dic–1 ene), Reyes (5–6 ene), Antroxu (dom–mar de Carnaval, calculado desde la Pascua),
  San Juan (23–24 jun), Día de Asturias (8 sep), cumpleaños (`CUMPLES`, vacío) y aniversario (`ANIVERSARIO`, null): faltan
  las fechas de Andrés. Las de uno a tres días salen la primera apertura de cada uno de esos días (`cfFiestaDia`); las de
  temporada (`TEMPORADAS`: otoño y Navidad) la primera vez y luego como mucho una vez por semana (`cfFiestaTemporada`,
  `DIAS_ENTRE`; cada día cansaba, Andrés 15/10/2026). Tienen prioridad sobre las sorpresas.
  Ver una: `?fiesta=<otono|halloween|navidad|nochevieja|reyes|antroxu|sanjuan|asturias|cumple|aniversario>` (`&nombre=` para cumple).

## Nombres de los apartados (13/10/2026, para no confundir)
- «Albaranes de compra» (`/albaranes`, abajo en el móvil «Compras»): los de proveedor que se leen con IA.
- «Albaranes de venta» (`/firmas`, abajo «Ventas»): los de TreyFACT a clientes; firmar, al camión, facturar.
  (3/11/2026) Pestaña «Por cliente» (antes «Todos»): una tarjeta por cliente con «N sin firmar / N sin copia / N por facturar»
  y «Dar copia»; al elegir cliente sale arriba su resumen (`cli-resumen`) con «Dar copia de los N firmados» y «Marcar facturados».
  «Sin copia» = firmado sin copia, correo ni WhatsApp (`sinCopia`). **Todo PDF de varios firmados (`copiaBtn`) marca «Copia
  entregada» solo** en los que no la tenían, con Deshacer (antes el PDF no apuntaba nada y se quedaba sin marcar).
  Avisos de facturación: uno solo para todo lo de meses anteriores (ámbar hasta el día 10, rojo después), solo en Inicio.
  (4/11/2026, Andrés: «cada albarán ocupa mucho») En el ordenador (≥769 px, `escritorio.css`) la lista es un solo panel con una
  línea fina por albarán en columnas fijas (nº · obra/cliente · fecha · importe · marcas): `.firma-card-linea` va `display: contents`
  dentro del grid de `.firma-card-info`; con «Al camión» (`con-camion`, botón de 124 px) la última columna se estrecha para que todo
  siga alineado. Solo las marcas hechas + «Sin copia» (`marca falta`, solo en el ordenador); con cliente elegido o en «Por facturar»
  no se repite el nombre del cliente (`sinCliente`). Pestañas más bajas. El móvil no cambia.
  **Versión nueva «En pruebas» (4/11/2026, solo Andrés; `lib/ventasNueva.ts`: `VENTAS_NUEVA_PARA_TODOS = false` → poner `true`
  cuando la apruebe; clase `v2` en la página y `fv2-*` en `estilos-c.css`)**: cabecera pequeña sin la frase («Subir» en el móvil);
  sin el desplegable de envío (queda el botón «Sin copia» en todas las pestañas menos «Por firmar»); «Por cliente» sin número;
  «Facturados» abre en el último mes con facturados y al salir se quita ese mes; en «Por facturar» cada cliente plegado en una
  línea (sin «Ver los N albaranes»); «N días sin firmar» en la lista (desde 2; rojo desde 7; `diasDesde(created_at)`); sin el
  aviso de «Al camión» salvo que haya algo en carga. Ficha firmada: estado tocable («Copia entregada / Sin copia», «Facturado /
  Sin facturar»), «Dar la copia al cliente» con Imprimir, WhatsApp y Correo; imprimir o «Descargar PDF» marcan la copia solos
  (`copiaSola`, con Deshacer); sin «Seguimiento». En el móvil, firmado: primero el panel y luego el PDF. «Siguiente albarán» /
  «Saltar este» con el orden de la lista que se veía (`guardarOrden` / `siguienteDe`, sessionStorage `cfVentasOrden`).
  Sin firmar: «Al camión» es un botón («No se firma aquí: mandar al camión»), no una casilla.
- «Órdenes de carga» (`/cargas`) va en el grupo Clientes, debajo de los de venta.
- En «Albaranes de venta», al elegir un cliente salen sus **obras y referencias** como botones (campo `obra` del albarán,
  REFERENCIA de TreyFACT) y la lista se agrupa por obra; en «Por facturar» cada empresa se parte por obras, con PDF y
  «Facturar esta obra». Las que son la misma escrita distinto se juntan solas (`lib/obras.ts`: `agruparObras`, `mismaObra`:
  sin tildes ni signos, palabras vacías fuera, abreviaturas, letras cambiadas, misma calle y número). Solo en el navegador.
- Lectura de la obra en el PDF (`firma_service._obra`): en TreyFACT la etiqueta «OBRA /» + «REFERENCIA» va en dos renglones a
  la izquierda y el texto a su derecha, en uno o dos renglones (a menudo centrado entre los dos); se junta todo. El 13/10/2026
  se releyó la obra de todos los albaranes ya subidos (arreglo puntual `obra_v2` en `database.py`).

## Novedades y tutorial
- (Versión de siempre; en la 2027 es la presentación de `v27/hola.js`.) `components/Novedades.tsx`: aviso que sale una vez por dispositivo al abrir la app (clave `cfNovedadesVistas` = `VERSION`);
  para avisar de cosas nuevas, cambiar `VERSION` y la lista `COSAS`. Última: `2026-12-16` (patatas de siembra; el botón grande lleva allí
  y el tutorial queda solo en el menú). Antes: `2026-11-19` (albaranes de compra nuevos para
  todos: subir varios, recibir mercancía, archivar o borrar varios). Antes: `2026-11-04` (entregar sin firma) y `2026-10-23` (tarifa de Inyectometal para todos;
  «Tarifas en la tableta» solo en el menú de la tableta). La anterior, `2026-10-19`: Pladur, Dinak, ladrillos, gas, morteros y
  piensos; familias en lista; «Para qué sirve»; tarifas en la tableta.
- `components/Tutorial.tsx`: tutorial guiado con hueco de luz sobre cada botón (`PASOS`: ruta, selectores `data-tour`/clase,
  texto; si no encuentra el botón, el cartel sale en el centro). Se abre desde las Novedades o «Tutorial» del menú (`abrirTutorial`).
  Al cambiar pantallas, mantener los `data-tour` (`nav-*`, `subir-albaranes`, `filtro-cliente`, `nueva-carga`).

## Tu círculo (cuenta) y turnos en el móvil (13/10/2026)
- `components/MenuCuenta.tsx`: inicial en un círculo arriba a la derecha (cabecera del móvil e Inicio) y, en el ordenador, fila
  con nombre y turno de hoy al pie del menú lateral (`lateral`, la tarjeta va `fixed` para que no la recorte el menú).
  Tarjeta: turno de hoy, mañana y el siguiente día que trabaja (equipos de la tienda: «Tienda» y los turnos de hoy de todos),
  Mis turnos, avisos, Mi código, Códigos y Márgenes (admin), tutorial y cerrar sesión. Sustituye a los enlaces de sesión.
  Melchor también lo tiene en la cabecera del reparto (sin tutorial); su tarjeta de turno y sus enlaces de abajo se quitaron.
- **Horario de Melchor en su pantalla (20/10/2026, opción C elegida por Andrés entre tres; «es nulo para la tecnología»)**:
  `components/HorarioReparto.tsx` + `horario.css`. `HoyCabecera` dentro de la cabecera verde de `RepartoPage`: «Hoy, martes 20 ·
  Entras 8:30 → Sales 18:30 · Comida de 13:30 a 14:30» (o «Libras», «Estás de vacaciones», «Festivo · nombre»). Debajo de lo de
  cargar, `HorarioReparto`: «Tu horario» con lo que queda de esta semana (desde mañana) y la semana que viene, un día por renglón
  con el nombre entero y «de 8:30 a 18:30» (entra y sale; la comida no) o «Libras»; el domingo solo si trabaja; la nota del
  cambio debajo. «Ver más turnos» → `/turnos`. Lee `GET /api/turnos/cuadrante` (lunes de esta semana, 14 días), que el
  service worker guarda para sin cobertura. Las otras dos opciones (casillas arriba, lista arriba) se descartaron.
- Turnos de una persona: «Semana | Mes» (`vistaP`; móvil empieza en semana, ordenador en mes). Semana = un día por fila con
  el horario grande, se desliza para cambiar de semana y el encargado toca un día para cambiarlo. Mes en el móvil = rayita de
  color por tipo (`tcal-<tipo>`) en vez de texto. «Turnos» sigue también en el menú (decisión de Andrés, primer mes).

## Inicio (13/10/2026, simplificado)
- Orden: saludo + subir albaranes + círculo · 3 accesos (precio, reparación, pedido; «firmar» ya no, está en la tarjeta) ·
  correo / vencimientos / avisos solo si hay algo · tarjetas Por firmar, Por facturar, Cargas en curso y Pedidos sin completar
  (solo si hay) · franja «Hoy en la tienda» (`EnLaTienda` en `TurnoHoy.tsx`) · «Para no olvidar» solo si hay algo · «Hoy»
  agrupado por tipo (se despliega). Las reparaciones listas y pedidos llegados salen como «buenas noticias», no como tarjeta.

## Versión nueva y «Por facturar» plegable (13/10/2026)
- `components/NuevaVersion.tsx`: cada 5 min y al volver a la pestaña mira si el archivo principal de `/` ha cambiado y saca
  la barra «Hay una versión nueva · Actualizar» (los ordenadores de la tienda tienen la app abierta todo el día).
- «Por facturar»: cada cliente se pliega (los de más de 3 albaranes empiezan plegados salvo con un cliente elegido) y hay
  «Plegar todos / Desplegar todos» (`plegado` en `FirmasPage`).

## Estructura
- `backend/` FastAPI + SQLAlchemy + SQLite. Migraciones = lista de `ALTER TABLE` en `app/database.py`
  (los arreglos puntuales de datos también van ahí, ejecutándose una sola vez).
  API en `app/api/`, lógica en `app/services/`, PDFs con ReportLab, IA con Claude
  (`extraction_service`, `carga_service`).
- `frontend/` React + Vite + TypeScript. Páginas en `src/pages/`, cliente API en `src/api/client.ts`,
  rutas y menú en `src/App.tsx` (carga por partes con `React.lazy`). CSS: `index.css` (base),
  `theme.css` (tema), `estilos-b.css` y `estilos-c.css` (ajustes posteriores), `escritorio.css` (repaso del
  ordenador, oct. 2026: menú que cabe en 1366×768, tabla de artículos compacta por debajo de ~1180 px,
  original al lado del albarán desde 1600 px, panel de firma con el botón siempre a la vista). Utilidades en
  `src/lib/` (`texto.ts` búsqueda sin tildes/fechas/plurales, `descargas.ts`, `estados.ts`).
- **Tarifas de proveedor** (desde el 13/10/2026 para la tienda también: admin, tienda y consulta; en el menú, grupo Mostrador): `/tarifas` → proveedor → familia → medidas → ficha. Las tarifas siguen en
  Google Sheets (las actualizan las tareas programadas de Claude); la app las lee con la acción `hoja` del Apps Script
  (`tools/correo-casafonso.gs`, la hoja tiene que estar compartida con casafonsomc), guarda copia en `tarifa_copias`
  y apunta cada precio visto en `tarifa_precios` (evolución). Lector por proveedor en `services/tarifas_service.py`
  (`LECTORES`: Hierros Santander, Zabaleta, Isoltubex, Silva, Pladur y Dinak, ladrillos y las hojas de la tienda: gas, morteros, piensos, mallas y alambres de El Sabio; Zabaleta trae cada línea de factura en «Detalle facturas», así que la evolución y la factura exacta salen de ahí, y en la app se enseña con una organización propia: 14 familias, grupos, tipo de pieza con sus medidas y un nombre claro por referencia, en `backend/app/data/zabaleta_catalogo.json`, generado con `tools/zabaleta-clasifica.py`; las referencias nuevas salen en «Nuevos (sin ordenar)» de su familia hasta que se añaden al clasificador; sus PDF están en la carpeta NAVARRO ZABALETA del Drive de casafonsomc, `Zabaleta_AAAA-MM-DD_nº.pdf`); Isoltubex (oct. 2026; **para todos desde el 16/10/2026**, decisión de Andrés; la marca `en_pruebas` de `TARIFAS` — `_prov`/`resumen` en `api/tarifas.py` devuelven 404 / la ocultan al resto — ya no la lleva ninguna desde el 19/10/2026; se queda para lo nuevo que haya que probar): hoja «TARIFA_ISOLTUBEX_2026» `1JGwp…` (hay dos copias viejas de abril con el mismo nombre: no usarlas), una pestaña por tipo de accesorio + SIN_NETO_AVISO; sin facturas (el coste es el de sus listas de netos, mes en las notas de INICIO). Se ordena con reglas en `services/isoltubex.py` (9 familias, grupos, tipo de pieza, medida «16 × ½″» y nombre claro; las referencias nuevas caen solas). Fotos del catálogo oficial (isoltubex.net, catalogoIsoltubex2025.pdf) en `frontend/public/catalogo/iso/`, por referencia y por tipo en `backend/app/data/isoltubex_fotos.json`, generadas con `tools/isoltubex-fotos.py` (correcciones a mano en FORZAR / XREF_GRUPO / XREF_REF); pegatinas `st-iso-*`). Pegatinas en `frontend/public/catalogo/` (generadas con
  `tools/pegatinas-catalogo.py`); las fotos de referencia se enlazan desde Obramat/Leroy Merlin (`lib/tarifas.ts`),
  no se copian al repo. En el ordenador (≥1100 px) las medidas van en filas con un panel fijo a la derecha
  (precio, coste y factura sin salir de la lista); en móvil, barra flotante «Ver ficha». La búsqueda sale en tabla en el
  ordenador; «/» lleva al buscador e Intro abre el primero. La factura abre su PDF (acción `archivos` del Apps Script sobre la carpeta ALBARANES/<proveedor>); si no lo encuentra, busca el nº en Drive.
- **Hierros: aclaraciones en la ficha (17/11/2026)**: `NOTAS_HIERROS` en `tarifas_service.py` (por descripción en minúsculas) → `apunte`
  en «Características». La chapa Ple-Leva madera 6000×890×0,6 iba por kilo por error: Andrés la puso a 144 € + IVA la chapa de 6 m →
  fila con U. fact. MT, 24 €/m (PVP 31,20 / 37,80); pesa 5,333 kg/m, así que el €/kg de factura × 5,333 = €/m. La evolución de la ficha ya no mezcla precios de otra unidad (`TarifaPrecio.unidad`).
- **Mallas J. Silva Moreira (14/10/2026; para todos desde el 16/10/2026)**: hoja «TARIFA_SILVA_MOREIRA_2026» `1ROnV…` en Mi unidad
  de Andrés (compartida con casafonsomc). Pestañas INICIO (nº de pedido) y TARIFA: una fila por rollo (código, familia, gama,
  alto/alambres/separación, metros, rollos/palé, coste del pedido 520.42043 de may-26, margen, PVP, PVP+IVA, €/m, precio desde
  5 rollos y de palé, con y sin IVA). Márgenes sobre coste fila a fila en las celdas amarillas (L tarifa, T desde 5 rollos, U palé): ligera 100 m 40/30/20 %,
  ligera 50 m 45/30/20 %, fuerte y nudo fijo 35/25/15 % (decisión de Andrés, 14/10/2026). PVP a 0,10 €. `desde` en TARIFAS
  obliga a releer copias anteriores a esa hora (la primera hoja `1oIoL…` está en la papelera).
  Lector `leer_silva` en `tarifas_service.py`: familia → gama → «Rollo de N m» con las medidas en botones. Precios por cantidad
  en `escalas` (nombre, pvp, pvp_iva, margen; columnas P–S y T–U de la hoja): filas en el panel del ordenador, línea en la barra
  del móvil y caja «Precio por cantidad» en la ficha (`tf-escalas`); la barra del móvil de la vista de siempre (tienda y Manolo) también lo lleva. La fecha del pedido sale de INICIO («del dd/mm/aaaa»). Fotos oficiales de jsilvamoreira.pt (Ovimor L → ligera, Ovimor M → fuerte, Nodimor →
  nudo fijo) en `frontend/public/catalogo/silva/`, por familia (`foto` del lector y `fotoArticulo` en `lib/tarifas.ts`). También
  sustituyen a la pegatina de la familia (tarjetas, cabecera, buscador): `claveFamilia` devuelve `silva-*` y `pegatina()` da la foto;
  estilo con borde blanco en `tarifas.css` (`img[src^="/catalogo/silva/"]`).
- **Pladur y Dinak (Construdeco, 16/10/2026; para todos desde el 19/10/2026)**: lectores en `services/construdeco.py`
  (`leer_pladur`, `leer_dinak`). Hojas de Mi unidad de Andrés compartidas con casafonsomc: «tarifa_pladur_construdeco»
  `1IK8J…` y «TARIFA_DINAK_2024_2026» `1-Se5r…`; las actualizan las tareas de los miércoles y los jueves con los pedidos
  de Construdeco (carpeta CONSTRUDECO `1118ym…`; los PDF se llaman por la hora del escaneo, así que no se enlaza la factura:
  la ficha dice de dónde sale el coste). `pestanas: None` (se leen todas; el lector busca la fila de títulos) y columnas por
  su título (Dinak añade columnas de meses). Se ordenan con reglas por la descripción: Pladur → Placas / Perfilería /
  Accesorios / Pastas y yesos (grupos, tipo de pieza y medida: placas por espesor «13 mm» y formato «1200×2500», canal y
  montante «48/30»…); Dinak → doble pared / simple pared / pellets Deko, la medida es el diámetro «Ø150» y el histórico de
  compra sale de las columnas de meses (`hist`, que `_ficha_lineas` usa si no hay líneas de factura). Pladur: la nota
  «Anterior: X € (mes año) → ±Y %» solo vale si el % cuadra con el precio (había notas copiadas de otra fila; `notas_mal`).
  Dinak: margen 25 % sobre la venta = +33,3 % sobre el coste; «PVP de tarifa Dinak 2026» (`pvp_fab`, `fabricante`); el mismo
  código Dinak en dos filas (030120020a/b) se junta en el del precio más reciente; filas sin descripción ni precio, fuera
  (`incompletas`). Fotos: Pladur e Isover del fabricante en `frontend/public/catalogo/pladur/` (`tools/pladur-fotos.py`);
  Placo y Dinak, de referencia de Obramat (`FOTOS_ADEO`, se enlazan); lo que no tiene una parecida, la pegatina. Pegatinas
  `st-pla-*` y `st-dk-*`.
  **Pedidos (16/10/2026)**: hoja «PEDIDOS_CONSTRUDECO» `1mmxp…` (Mi unidad de Andrés, lector casafonsomc; `PEDIDOS_CONSTRUDECO`
  y `"pedidos"` en `TARIFAS`): una fila por línea de pedido de Pladur y Dinak desde 2024 (Fecha dd/mm/aaaa · Documento ·
  Tipo Compra/Presupuesto/Devolución · Tarifa Pladur/Dinak · Código · Descripción · Ud · Cantidad · Precio neto · Importe ·
  ID PDF · Observaciones; códigos y documentos como texto). Sacada de los 100+ PDF de la carpeta de pedidos (OCR; las líneas
  sin código llevan el puesto por la descripción, y se corrigieron códigos mal leídos). `actualizar` la lee junto con la
  tarifa (pestañas `construdeco.PEDIDOS + nombre`); `_con_pedidos` da a cada artículo sus líneas (por código; Dinak primero
  la ref. de Construdeco; si no, por la descripción: mismos números y una palabra en común) → evolución exacta, fecha del
  último pedido, precio anterior y «Abrir pedido (PDF)» (`pdf` → drive.google.com/file/d/…). Si el último pedido trae otro
  precio que la hoja, «Revisar precio» y un apunte; si el código de la hoja no es el de los pedidos, también se apunta.
  Presupuestos (Pladur, R24-003271): «De dónde sale el coste · Presupuesto», no cuentan como compras.
- **Ladrillos (16/10/2026; para todos desde el 19/10/2026)**: hoja «TARIFA_LADRILLOS_2026» `13c9n…` en Mi unidad de Andrés (tiene que
  estar compartida con casafonsomc como lector). Hecha desde la hoja de mostrador **vigente desde el 09/09/2026**
  (`Hoja_Mostrador_Ladrillos_ago2026.pdf`, compra del 08/08/2026; las hojas «Tarifa_Ladrillos_*» e «Importacion_TreyFact_Ladrillos»
  de mayo en Drive son **antiguas**). Pestañas INICIO y TARIFA: una fila por ladrillo; el lector `leer_ladrillos` busca las columnas
  **por su nombre** (Código, Familia, Grupo, Producto, Medidas (cm), Uso, Ud/m², Kg/ud, Ud/palé, Se compra por, Coste (€) por
  centena, Fecha, Pedido, Coste anterior (€), Fecha anterior, PVP/ud, PVP palé, Notas; el resto son fórmulas para Andrés).
  Se vende por unidad; el palé completo va en `escalas` con `cantidad`, `total` y `total_iva` (lo que vale el palé entero; `pvp`
  por pieza). «Precio a confirmar» en Notas = coste de compra antiguo (aviso en la ficha; hueco de 4 y de 6: Andrés aún no
  los ha comprado a precio nuevo, 16/10/2026). Familias en el orden de la hoja
  (`orden_hoja`), pegatinas `st-lad-*` y `st-prov-ladrillos` (`tools/pegatinas-catalogo.py <carpeta> <nombres>` genera solo esas),
  fotos de Cerámica Campo en `frontend/public/catalogo/lad/` (de su web; el rasillón machihembrado, del dibujo de su ficha técnica,
  porque en la web no tiene foto) y de referencia (Obramat, se enlazan) para lo de Alar, que no es de Campo (`FOTOS_LAD`). m², kg y palé con `datosPieza` (lib/tarifas.ts). Margen: palé ≈15 % (al euro), suelto ≥30 % (a 0,05 €).
- **Inyectometal (21/10/2026; para todos desde el 23/10/2026)**: hoja «TARIFA_INYECTOMETAL_2026» `1i4Iy…` en Mi unidad de Andrés
  (compartida con casafonsomc **como editor**: se rellenó desde el navegador de la app con su sesión). Sale de la tarifa **M26**
  que manda Inyectometal (aleon@inyectometal.com) en `Tarifa.csv` a casafonsomc: en vigor desde el **03/08/2026**, une el
  catálogo y el «librito» de netos, 1.373 referencias. Los descuentos de Casa Fonso están en la hoja (columna «Dto. %», uno para
  el catálogo y otro para los netos, y el segundo descuento en B15), **no en el repo** (es público). Una pestaña: arriba los márgenes por familia (B6:B14, sobre
  coste; Andrés aprobó 40 % casi todo, 30 % racores para polietileno —así quedan como Obramat—, 45 % juntas y pequeño material),
  debajo una fila por referencia: Grupo (cód. corto LR1, CU2…; familia y grupo salen de la tabla R:T por fórmula), Código y EAN
  (texto), Descripción, Precio tarifa M26, Dto. %, y por ARRAYFORMULA en la fila 18: Coste neto, Margen %, PVP con IVA (al alza
  a 0,05 €; 0,10 € desde 5 €; mínimo 0,10 €), PVP sin IVA (= con IVA ÷ 1,21), Evol. coste %; más Última compra / Pagado entonces
  (la factura 2025/A/8994 del 02/10/2025, la única por correo, y el albarán A/9721 de 2024) y Aviso (las excéntricas: la M26
  sale mucho más barata que lo pagado, revisar). La hoja está en español: decimales con coma y fórmulas con «;».
  Lector `services/inyectometal.py` (`leer`): columnas por su título; el tipo de pieza y la medida salen de la descripción
  («CODO LATON H-H 1/2» → «Codo latón H-H» · «½″», «CONTRA-ROSCA» → «Machón», variantes cromado/EVO/ECO/R/paso reducido al
  tipo, serie del cobre «(serie 270)», latiguillos «⅜″ × ⅜″ · 75 cm»); en latón, válvulas, riego, flotadores y juntas la medida
  del filtro es la rosca (`_principal`). `pvp_fab` solo en lo del catálogo (descuento grande). La evolución: lo pagado y el coste M26
  (`hist_extra`, que `_ficha_lineas` añade).
  **Fotos del catálogo (5/11/2026, Andrés: «muy visual, como en el catálogo»)**: del catálogo general de su web
  (CATALOGO-GENERAL-MAYO-2023.pdf; cada producto = título + foto + tabla Ref./EAN) con `tools/inyectometal-fotos.py` →
  `frontend/public/catalogo/iny/i<xref>.webp` y `backend/app/data/inyectometal_fotos.json` (por referencia —«3001 C» = 3001C— y
  por EAN, más el título y la página de cada foto). `inyectometal.foto()`; lo que no sale en el catálogo (netos, EVO, nuevas) coge
  la foto más repetida de su tipo de pieza y, si no, de su grupo (`_fotos_por_tipo`, `foto_de_tipo`). En la lista de la familia
  cada línea lleva la foto a la izquierda (`fotoCatalogo` / `fotoComun` en `TarifasPage.tsx`, `tfn-con-foto`; al abrir las medidas
  no se repite), en la tableta al lado del nombre de cada pieza (`mo-grupo-foto`) y en la ficha «Foto del catálogo de
  Inyectometal». Las familias y el proveedor, una foto del catálogo en vez de pegatina (`iny-<archivo>` en `INYECTOMETAL` de
  `lib/tarifas.ts`, `pegatina()` la resuelve). Si llega un catálogo nuevo: volver a pasar el script (las fotos van por xref).
  Si llega una tarifa nueva de Inyectometal: mismo formato (CodigoArticulo;CodigoAlternativo;Descripcion;Precio;dto…): cambiar en
  la hoja precio de tarifa y descuento de cada código (casan quitando los espacios) y mantener las fórmulas de la fila 18.
  **Tarifa de enero a junio de 2027 (puesta el 29/12/2026)**: el título de la columna es ahora «Precio tarifa» (el lector acepta también el de
  antes); desde cuándo vale lo dice A2 («en vigor desde el dd/mm/aaaa»: no quitarlo); «Coste anterior» (columna Q) guarda el de la M26 y
  de ahí sale el ▲/▼. «Aviso»: «No viene en la tarifa de 2027…» (214 referencias, casi todo cromados: siguen con la M26 y la ficha dice que se
  pregunte antes de pedirla) y «Revisar: …» (10 saltos raros por confirmar con Inyectometal: Sanicap, 4487, 5891, 5912 y 3309). Los tres
  últimos siguen con el precio de la M26.
- `eur()` enseña el tercer decimal por debajo de 1 € si lo tiene (0,242 € con IVA); los importes (cantidad × precio) con `eurC`.
- **Bombonas de gas (16/10/2026; para todos desde el 19/10/2026)**: hoja «TARIFA_GAS_BOMBONAS» `17sRs…` en Mi unidad de Andrés
  (compartida con casafonsomc), pestaña TARIFA: Familia | Grupo | Artículo | PVP con IVA | Sin IVA (fórmula, solo para mirar).
  No es tarifa de compra: solo el PVP con IVA de las hojas plastificadas de la tienda, que Andrés cambia a mano (decisión suya:
  los precios tal cual los tenía). Lector `services/gas.py` (`gas.leer`): «Butano y propano» (Repsol, Cepsa, Casco vacío) y
  «Bombonas camping» (Cargas, Envases, Envase + carga), en el orden de la hoja
  (`orden_hoja` y `orden` de cada fila, como ladrillos). Sin IVA = con IVA ÷ 1,21 con 4 decimales. `solo_pvp` en artículos y ficha: sin botón «Coste», ni
  coste, margen, evolución, compras, proveedor ni leyenda ▲/▼; en la ficha, `MismoGrupo` con el resto del grupo. Pegatinas
  `st-prov-gas`, `st-gas-butano`, `st-gas-camping` (`tools/pegatinas-gas.py`; bombonas genéricas, sin marcas ni logos).
  **Cuadrícula (16/10/2026, Andrés)**: `"vista": "cuadricula"` en `TARIFAS` (sale en `tarifa()`): al entrar en la tarifa salen todas
  de golpe con foto, nombre corto y precio (`components/CuadriculaTarifa.tsx` + `cuadricula.css`), sin pasar por familias. Rejilla
  de 6 columnas: cada grupo ocupa tantas como artículos tiene y el de uno solo (casco vacío) es una tarjeta ancha de dos, así
  las filas quedan completas (Repsol 3 + Cepsa 3 · Casco 2 + Cargas 4 · Envases 2 + Envase+carga 4; Andrés la quería simétrica).
  Estrecho (<1100 px: móvil y tableta en vertical): cada grupo en su fila. Ordenador y móvil: la tarjeta abre la ficha; Con IVA |
  Sin IVA en la cabecera. Tableta (`MostradorPage`, `rejilla`): a todo lo ancho sin el panel de la derecha, más grande; cada toque
  suma uno a lo apuntado (número encima y «−»), barra abajo con lo apuntado, el total y «Ver lista». Fotos en
  `frontend/public/catalogo/gas/` (`tools/gas-fotos.py`: Repsol de su tienda online, Cepsa de su cartel, Campingaz de tiendas de
  camping) y `gas.foto()` elige la de cada fila; las rojas de camping y sus envases (2,8 y 0,5 kg) van dibujadas porque no se sabe la marca.
  Si la tienda saca fotos suyas, sustituir esos .webp con el mismo nombre.
  (23/11/2026: Andrés dio los precios nuevos de butano, propano y ligera de Repsol; cambiados en la columna D de la hoja desde
  el navegador con su cuenta, `…/spreadsheets/u/1/d/…`: con la de casafonsomc la hoja es solo de lectura. Cepsa, sin tocar.
  Para que salieran ya a toda la tienda, `"desde"` en `TARIFAS["gas"]` (obliga a releer la copia) y publicar: los aparatos
  abiertos recargan con «Hay una versión nueva». Es la forma de forzar una lectura sin entrar en la app.)
- **Morteros y cementos · Piensos (17/10/2026; para todos desde el 19/10/2026)**: igual que las bombonas, de las hojas plastificadas
  de la tienda (fotos de Andrés) y en cuadrícula. Hojas «TARIFA_MORTEROS_CEMENTOS» `1EJWG…` (la primera, `1BvDP…`, está en la papelera) y «TARIFA_PIENSOS» `1NOFS…` (la anterior, `1aY4m…`, en la papelera) en Mi
  unidad de Andrés (compartidas con casafonsomc), pestaña TARIFA. Costes sacados de Drive el 17/10/2026: morteros de Grupo Puma
  (facturas FNV-…), Tudela Veguín (cemento, CEM V/A 32,5 N de 35 kg: el saco morado) y Construdeco (Prefasec y piedra país, pedidos);
  piensos de **Almacenes Blanco** (Navia; los códigos .00xxxx de la hoja son los suyos; sus facturas llegan en papel y en Drive solo
  hay hasta dic-2025). Los piensos son de **Biona (De Heus)**; algunos ya con otro nombre: Bovitac → Kamperina Plus Tac, Creceba →
  Crecimiento Pollos Oro, Arranque Tradición → Arranque Pollos Oro; Kovital es de terneros (grupo «Vacas y terneros»). Ray grass Nui
  de Rocalba y Xardinagro/Camponovo (Friskies, ray grass, diatomeas). IVA de los piensos según sus facturas: grano, harina
  de cereal y patata al 4 %, lo demás al 10 %. En la hoja de la tienda ponía «Iberplus»: es el Iberplast de Placo. Bovitac pasó a
  saco de 25 kg (10,65 €, 17/10/2026). Los ** de la hoja de la tienda de morteros quieren decir **IVA aparte** (Andrés): Prefasec,
  piedra país y árido llevan «Sí» en la columna «IVA aparte» y su precio es sin IVA (el con IVA = × 1,21 a céntimos). Si un margen
  sale negativo, la ficha lo pone en rojo (`tf-margen-neg`). Lector común de las hojas de la tienda en `services/hoja_tienda.py` (también lo
  usa `gas.py`): columnas por su título, obligatorias Familia | Grupo | Artículo | PVP; opcionales IVA aparte (Sí = el PVP va sin
  IVA), Formato («Saco 25 kg»,
  sale debajo del nombre y da la unidad saco/bolsa), IVA (piensos al 10 % por defecto, patata 4 %; el sin IVA = con IVA ÷ (1 + IVA)),
  Código, Nota, y Coste / Fecha coste / Factura / PDF (si hay coste, la ficha enseña coste, margen y la factura; si no, `solo_pvp`).
  `morteros.foto` / `piensos.foto` eligen la imagen por el nombre (y si no, por el grupo). Morteros: fotos de los sacos en
  `frontend/public/catalogo/mor/` (`tools/morteros-fotos.py`). Piensos: fotos reales del saco en `frontend/public/catalogo/pi/fotos/`
  (`tools/piensos-fotos.py`: Biona/De Heus de su web y de tiendas agrícolas, Friskies, Regenera, Massó, Rocalba; `piensos.FOTOS`); lo
  que no tiene foto de su marca (grano, harinas, pulpa, patata, sal, abono suelto, V. Energía, Kilate gatos, el pienso de perros del
  saco azul) lleva el dibujo en `frontend/public/catalogo/pi/` (`tools/pegatinas-piensos.py`, también el árido a granel y las pegatinas
  `st-prov-morteros` / `st-prov-piensos`). Si la tienda saca fotos de esos sacos, ponerlas en `pi/fotos/` y añadirlas a `FOTOS`.
  **Lista en el ordenador (17/10/2026, Andrés: la cuadrícula de los piensos quedaba enorme)**: `"vista_ordenador": "lista"` en TARIFAS →
  en ≥1100 px, `ListaTarifa` (tarjeta por grupo, una línea por artículo con foto pequeña, nombre, saco y código, y precio; columnas
  que se reparten solas). Botón «Lista | Fotos» al lado del buscador (`tf-vista-pc`, se recuerda en `cfTarifaVistaPc` por tarifa).
  Móvil y tableta, con la cuadrícula.
  Cuadrícula (`CuadriculaTarifa`, `repartir`): grupos de 6 artículos como mucho; si una fila de 6 queda corta, los grupos que quepan
  pasan a tarjetas anchas hasta llenarla (las 3 juntas, solas en su fila, ocupan las 6 columnas), así que el orden de la hoja
  decide cómo casan las filas. El precio va siempre a la misma altura aunque el nombre ocupe dos renglones.
  **«Para qué sirve» (17/10/2026, Andrés)**: en la ficha (lo primero tras el precio; en el ordenador, arriba a la derecha) y en el
  panel de la tableta, para qué se usa cada producto, los datos que suele preguntar el cliente (tipo/norma, rendimiento, espesor,
  fraguado, proteína, etapa…) y un consejo, con enlace a la ficha del fabricante de donde sale. Datos en
  `backend/app/data/fichas_morteros.json` y `fichas_piensos.json` (de la ficha técnica o la web del fabricante; si no la tiene,
  de una tienda que copia su etiqueta; nada inventado: lo genérico —grano, sal, patata— solo lleva el uso; `fuente` es la web y
  `fuente_nombre` lo que se dice si no es la del fabricante; `palabras` casa con el nombre del artículo, gana el primero) y
  `services/fichas_producto.py`; si la hoja de Drive lleva una columna «Para qué sirve», su texto manda. Componente
  `components/ParaQueSirve.tsx`. En la cuadrícula de la tableta, botón «i» en cada tarjeta que tiene ficha (`onInfo`) → cajón a
  la derecha (`PanelInfo`, `?i=prov|ref`, atrás lo cierra). Sin ficha aún: V. Energía, Cerdos crecimiento, Kilate gatos, pienso
  de perros del saco azul y Mezcla 50 % (no se sabe qué lleva); «Nutricun Único» solo con lo que dice el nombre (¿Cunitec Único?).
  Al añadir un producto a la hoja, añadir su ficha al JSON.
- **Mallas y alambres de El Sabio (13/11/2026; para todos desde ese mismo día, decisión de Andrés)**: hoja «TARIFA_MALLAS_ALAMBRES» `1Uic…` en Mi unidad de Andrés (compartida con casafonsomc como lector; la primera,
  `18_j0…`, en la papelera), una pestaña («Untitled»; `pestanas: None`). Coste = **neto de la extranet de El Sabio** (tarifa − dto. − 3 %,
  13/11/2026; en los albaranes de 2024–25 venían a menudo con 30+6(+2) %, o sea algo más baratos). Columnas: Familia | Grupo | Artículo |
  **Medida** | Formato | PVP con IVA | **Rollo entero (con IVA)** | **Rollo de** | IVA | Código | Coste sin IVA (por metro/kilo) | Coste del
  rollo | Fecha coste | Factura | Proveedor | Tarifa El Sabio | Dto. El Sabio | Nota. **Lo principal es el metro o el kilo**
  (Andrés: «se suele vender por metros»; Formato «Por metro» → unidad m, «Por kilo» → kg; mallas, cable y alambre de 25/40 kg) y el
  rollo entero va como escala con `cantidad`/`total` (como el palé de los ladrillos: «rollo 50 m 84 €» en la línea, tabla «Rollo
  entero o al corte» en la ficha con `escalas_suelto`/`escalas_nota`; en la tableta se apunta el rollo como el palé, `udEscala`).
  Lo que solo va en rollo (barrera, alambre de 5 kg): Formato «Rollo 5 kg», sin escala. Márgenes sobre coste (Andrés, 13/11/2026):
  **por metro/kilo 40 %, rollo entero 30 %, solo rollo 35 %**; con IVA al alza a 0,05 € (metro/kilo) y al euro (rollo).
  **Vista en familias, no en cuadrícula** (Andrés: «el mismo con distintas medidas, no una imagen grande para cada medida»): «Medida»
  en el lector común → `tipo` = Artículo y `medida_c` = Medida, y la familia junta cada pieza en una línea que se abre en sus medidas
  (`_grupos_sub`), con la foto a la izquierda (`fotoCatalogo` acepta `/catalogo/sab/`). Lector `services/sabio.py` sobre
  `hoja_tienda.leer`: familias Mallas metálicas · Mallas plásticas y telas · Alambre · Cable de acero. Alambre: la tabla de
  equivalencias de la tienda (n.º de París, diámetro, m/kg, kg de 100 m) va en «Para qué sirve» con los metros de su rollo
  (`sabio.EQUIV`, `equivalencia`). Fotos de la extranet en `frontend/public/catalogo/sab/` (una por tipo; `sabio.FOTOS`; la familia y
  el proveedor usan `sab-*` en `lib/tarifas.ts`). Erratas de la hoja de la tienda: 390833 es un poste (la malla verde 25×25 es 390933);
  290115 (25 kg n.º 19) ya no está en El Sabio y no se pasó; 364302 (mosquitera de fibra) ya no sale en la extranet (precio de la hoja).
- **Forrajes (13/11/2026)**: familia «Forrajes» al final de TARIFA_PIENSOS (filas 42–48, IVA 10 %): pacas pequeñas de paja y forraje,
  grandes de 4 cuerdas (paja 50 €, forraje, veza en rama) y de 6 (forraje/veza, avena). Fotos de Wikimedia Commons (`tools/forrajes-fotos.txt`)
  en `pi/fotos/paca-*.webp`, elegidas en `piensos.PACAS` por nombre, grupo y formato.
- **Precio con IVA por defecto en todas las tarifas (15/10/2026, decisión de Andrés)**: familias (las dos vistas), ficha,
  búsqueda, panel del ordenador, barra del móvil, Manolo y la tableta enseñan primero el precio con IVA; el sin IVA va al lado.
  Botones «Con IVA | Sin IVA | Coste» (`MODOS`, «Con IVA» el primero); lo elegido se recuerda en la pestaña y la ficha y la
  búsqueda lo siguen (`modoGuardado`/`guardarModo` en `lib/tarifas.ts`, clave `cfTarifaModoIva`). `conIva()` usa el PVP+IVA
  de la hoja y, si falta, PVP × 1,21.
- **Zabaleta, facturas de octubre a diciembre de 2026 (29/12/2026)**: la hoja llega a la factura del 15/12/2026 (65 facturas). Reglas de
  la pestaña «Tarifa»: Nº compras = facturas distintas con esa referencia; precio anterior = el de la factura de antes (aunque sea
  igual); mínimo = 12 meses hasta la última compra; aviso «▲ REVISAR» si sube más del 10 %; los cargos anulados por un abono no
  cuentan. Las referencias nuevas se ordenaron con `A_MANO` en `tools/zabaleta-clasifica.py`. PE040 es el PAL10040 más caro (`tambien`).
- **Tarifas: códigos y vista nueva (13/10/2026)**.
  - Zabaleta, arreglos al leer la hoja (`_comodines_zab` y `_equivalencias_zab` en `tarifas_service.py`, datos en
    `backend/app/data/zabaleta_ajustes.json`; valen para todos): (1) **códigos comodín** (INC, $4016, $5036…: Zabaleta los usa
    para lo que no tiene código y la hoja juntaba en una fila artículos distintos con el precio del último): cada descripción
    de «Detalle facturas» va como artículo propio (`ref` = `INC~<slug de la descripción>`, `comodin`), con su coste, el margen
    de su grupo y el PVP redondeado como la hoja (`_pvp_zab`); si ya está con su código (misma descripción o «REF PM720»), se
    queda solo ese. Su familia y nombre, en `articulos` del JSON. (2) **mismo artículo con dos códigos**: «antes» (Zabaleta le
    cambió el código: se enseña el nuevo con el histórico de los dos; el viejo abre la misma ficha y se busca) y «tambien»
    (PE020 → PAL10020, más caro). Dos referencias con el mismo nombre claro en la misma familia se juntan solas como «antes».
  - Isoltubex: la misma pieza en la lista de netos y sin neto (PEX16-B4 / PEX-A16B4) → se queda la de precio, la otra como
    «también» (`isoltubex.leer`). «Marsella reducido 1/2 M - 3/8 H» ya sale como ⅜″ × ½″.
  - **Vista nueva de la familia (para todos desde el 19/10/2026)**: `TarifaFamiliaPage` = `FamiliaNueva` (la de antes,
    `FamiliaActual`, con botones de medida, se quitó). Medidas arriba (`mp`/`op`/`ms` de cada pieza, de `medida_principal` y
    `medidas_de`: «todo lo de 20», una reducción 3/4"×1/2" sale también en 1/2"; solo si hay ≥4 y alguna junta grupos
    distintos; `?medida=` en la dirección). Grupos con varias piezas de la misma medida (tubos con `metros`, `repes`, etiquetas
    repetidas) van en filas con código, precio y €/m; los demás, en botones. Código a la vista en filas, panel, barra del móvil,
    tabla de búsqueda y ficha (código antiguo, «también sale como», aviso de comodín, €/m). Clases `tfn-*` en `tarifas.css`.
  - **Familia en lista (16/10/2026, opción B elegida por Andrés entre tres)**: en la vista nueva ya no hay botones de medida.
    Cada subcategoría es una lista y todo va en líneas (nombre, código, precio), igual tenga medidas o no: lo que tiene varias
    medidas es una línea con «desde X €» y flecha que se abre en una línea por medida (código y precio). Con `mezclar` (lo pone
    el servidor en las tarifas que van por nombre, no en el orden de la hoja ni en Hierros) se mezclan por orden alfabético lo
    de medidas y lo suelto (`piezasDe`). Un grupo de una sola medida sale como suelto. En el móvil empiezan cerradas; en el
    ordenador, abiertas si la familia tiene ≤40 artículos. «Abrir/Cerrar todas las medidas» (`todas`) y las que se tocan a mano
    (`a`) van en la dirección: al volver de la ficha sigue igual. Cerrada, la línea dice las medidas («3/4" · 1 1/4"» o «8 medidas
    · de X a Y») y ▲/▼ si alguna cambió. Hierros: la línea de la medida dice «50×50×3» en vez de «3». Clases `tfl-*`.
    **19/10/2026, Andrés: «todas las tarifas como están para mí, de la misma forma para el resto»**: todas las tarifas sin
    `en_pruebas`, solo `FamiliaNueva` y sin los `esEncargado()` de Resultados, panel y ficha (código a la vista para todos).
    La tienda y Manolo ya veían el coste y el margen; eso no cambia.
  - Cabecera (`Cabecera` en `TarifasPage.tsx`, `.tf-cab` en `tarifas.css`; 23/10/2026): en el ordenador título y botones en la
    misma fila si caben (el título pide 300 px); si no, los botones bajan a otra fila a la derecha. La tabla de datos de la ficha
    (`.tf-carac`): el título del dato como mucho el 45 % del ancho.
  - Pruebas: `backend/tests/test_tarifas.py` (datos inventados: el repo es público, no van precios reales).
- **Los precios se ponen al día solos (29/12/2026, Andrés)**: antes, un aparato con la app abierta todo el día seguía con los
  precios de cuando se abrió. Servidor: `ts.arrancar_repaso` (hilo, en el `lifespan` de `main.py`) vuelve a leer de Drive las hojas con
  más de 1 h, de lunes a sábado de 8 a 20, sin que entre nadie. `GET /api/tarifas` y cada tarifa llevan **`version`** (cambia si la hoja trae algo
  distinto, si falló la lectura o si se puso un precio desde la app; leerla otra vez igual no la cambia). Pantallas: con la app abierta, cada
  10 min se pide la lista y se vuelven a bajar **solo las que cambian de `version`**: `lib/tarifasAlDia.ts` en la de siempre y la tableta
  (`cache`, `guardarTarifa`, `useAlCambiarTarifa`; lo que se vea en pantalla cambia sin tocar nada) y `cargarPrecios` en `v27/precios.js`.
  Si Drive falla, se dice siempre «Se enseña la copia del…» (antes solo a la primera visita), también en la versión 2027.
- Horas: `created_at` y similares en UTC; campos de firmas y turnos en hora de Madrid (ver informe
  en el historial de git, commit «Revisión completa»).

## Tornillería y fijaciones (20/11/2026, «En pruebas»: solo Andrés)
El pasillo de ferretería, que lleva el precio a mano en la balda, metido en las tarifas (`"tornilleria"` en `TARIFAS`, con
`en_pruebas`; para pasarla a todos, quitar esa marca; la PDA no la mira mientras esté en pruebas). Informes en el proyecto de
claude.ai (`claude/tornilleria-app-2026-11-20.md` y los anteriores).
- **Hoja** «TARIFA_TORNILLERIA_2026» `1GTc6…` (las cuatro anteriores del 20/11, `1I-Dd…`, `1tC2o…`, `13xO5…` y `16k-M…`, en la papelera) (Mi unidad de Andrés, lector casafonsomc), pestaña TARIFA en el formato de las hojas
  de la tienda: Familia | Grupo | Artículo | Medida | Formato | PVP con IVA | … | Código | Coste | Fecha coste | Factura |
  Proveedor | Nota, y detrás columnas solo para la tienda (EAN, «Origen del PVP»…). 1.791 medidas (1.745 + 46 de la tarde del 20/11), una fila por medida (cincado,
  pavonado o media rosca no abren fila; el inox va en su familia), 11 familias y 57 grupos (el tipo de pieza con su DIN).
  Coste: último albarán de Cofan o Caminoval y, si no hay, la web de Cofan del 20/11/2026 (tarifa − 60 %; en lo de Caminoval
  sin albarán es solo de referencia, lo dice la «Nota»). La generan los guiones del proyecto (`claude/tornilleria-generar-*.py`);
  regenerarla sube una hoja nueva con otro id (cambiar `tornilleria.HOJA`).
- **Facturas de Caminoval (20/11/2026, tarde; Andrés: «si se compró a Caminoval, no tener precio de Cofan»)**: leídas las 67 facturas de
  enero de 2024 a noviembre de 2026 (carpeta ALBARANES/CAMINOVAL de Drive y correo; 1.772 líneas). Cada línea se casa con su fila
  por el código de Caminoval o por la descripción (tipo + medida). Lo comprado allí lleva **su coste de factura** («Proveedor» =
  Caminoval, «Factura» = nº, «Origen del coste» = «Albarán exacto»): 176 filas (los «CHT» de Index son **anclajes de camisa con
  tornillo**, no tornillos de hormigón: sus compras van en esas filas); con albarán de Cofan, 56. Si se compró a los dos,
  manda la compra más reciente y la otra va en «Nota». «Se compra a» = dónde se compró de verdad. Lo que no sale en ninguna
  factura sigue con la web de Cofan; el **inox hexagonal sin factura va con el coste de Cofan + 50 %** (lo comprado a Caminoval
  salió así de más). 44 filas nuevas, todas con factura: abrazaderas de plástico abiertas (Index AB-PR) y cerradas (AB-GU),
  ligeras, de un pie, sin fin inox, tirafondo de abrazadera, abarcón, anclaje con argolla, sujetacables, gancho en S, remache
  bronce, Allen DIN 7984 y medidas que faltaban (Power-Cut, taco rastrel, Fischer, AISC, cubierta). Los códigos comodín de
  Caminoval (acaban en .000000) no sirven para casar: son de muchas piezas. Los guiones están fuera del repo (proyecto de claude.ai).
- **Precio de venta**: 112 leídos de las etiquetas verdes de la balda (fotos del 20/11/2026) y 1.680 **calculados** en la propia
  hoja (coste + 70 % + IVA, al alza a 0,05 €; el margen está en la pestaña Notas). «Origen del PVP» dice cuál es cuál → el lector
  marca `pvp_calculado` (`calc` en las listas) y la app pone **«≈»** delante del precio (`Aprox` en `TarifasPage.tsx`) y un aviso
  en el panel, la ficha y la tableta: puede no coincidir con la etiqueta.
- **Cambiar el precio desde la app** (Andrés: «luego ya los cambio yo en la aplicación»): `"pvp_editable"` en `TARIFAS` → tabla
  `tarifa_pvp` (modelo `TarifaPvp`: proveedor, ref, pvp_iva con IVA, quién y cuándo), que **manda sobre la hoja**
  (`ts.datos_de(db, prov, c)`: lector + precios de la app; lo usan `tarifa()`, `ficha()`, las etiquetas y la PDA).
  `PUT /api/tarifas/{prov}/pvp {ref, pvp_iva}` (solo admin; `null` = volver al de la hoja; en otra tarifa da 422). En la app:
  «Cambiar precio» en el panel del ordenador, «Precio» en la barra del móvil y en la ficha (`HojaPrecio` en
  `components/TarifaExtras.tsx`); al guardar se retoca lo ya leído sin volver a pedirlo (`aplicarPrecio`). Como va por `ref`
  (grupo + artículo + medida), sobrevive a regenerar la hoja.
- **Lector** `services/tornilleria.py` sobre `hoja_tienda.leer` (prefijo `tor`): pasa el EAN, marca los calculados y pone la
  medida del filtro (`mp`: «M8x50», «M8 (Ø ext. 24)» → «M8»; `mp = ""` = sin filtro en abrazaderas, puntas y varilla; `_item`
  respeta el `mp` del lector). En la app: familia → **índice de tipos con foto** (`"tipos"` en `TARIFAS`; `tfx-tipos`, lleva al
  apartado) → línea («Hexagonal M8») → medidas. Con `tipos` la foto va en el título del tipo, no en cada línea.
- **Fotos**: una real por tipo en `frontend/public/catalogo/tor/` (480 px, de la ficha de cada producto de cofan.es;
  `tools/tornilleria-fotos.py` las baja y recorta; `tornilleria.FOTOS` elige por palabras del grupo, lo concreto delante).
  **Todos los tipos llevan foto (20/11/2026, Andrés: «sin las fotos no hacemos nada; son cosas muy pequeñas y por el nombre
  de la norma no las encontramos»)**: lo que no es de Cofan lleva la del fabricante (`OTRAS` en la herramienta): **Index**
  (indexfix.com → abrazaderas de plástico abierta AB-PR y cerrada AB-GU, ligera AB-PU, gancho en S, sujetacables, tornillo de
  fibrocemento para el de uralita, 7504-N, tirafondo PZ, taco rastrel; su web a veces contesta «One moment, please»: se
  reintenta) y **Fischer** (media.fischer.group: DuoPower, SX Plus, DuoBlade); abarcón y anclaje con argolla, de otras secciones
  de cofan.es; el grampillón no tiene foto en ninguna y va **dibujado** (`grampillon()` en la herramienta). Parecidas, no la
  pieza exacta: Power-Cut (torx de Cofan), Allen cabeza baja (la del DIN 912) y remache bronce (el de aluminio). Si un tipo
  junta piezas de aspecto distinto (tacos Fischer), **cada línea lleva su foto** (`fotoPropia` en `TarifasPage.tsx`). Un grupo
  nuevo en la hoja sin regla en `FOTOS` sale sin foto: añadirla siempre. Familias y proveedor: `tor-*` en `lib/tarifas.ts` (`TORNILLERIA`,
  nombres exactos de la hoja); estilos `img[src^="/catalogo/tor/"]` en `tarifas.css` y `mostrador.css`.
- **Etiquetas de balda desde las tarifas** (solo Andrés: `ETIQUETAS_TARIFA_PARA_TODOS = false` en `lib/etiquetasTarifa.ts`; vale
  para cualquier tarifa de familias): botón «Etiquetas» en la familia → se tocan las medidas (o «Marcar las N medidas» de una
  línea) y «Imprimir»; también «Etiqueta» en la ficha. La lista se queda en el aparato (`cfEtiquetasTarifa`, hasta 240) para ir
  de una familia a otra. `GET /api/tarifas/etiquetas?items=tarifa|ref~…&inicio=` (admin y tienda) → `ts.etiquetas` →
  `label_service.generate_shelf_labels_pdf`: los mismos folios de 97 × 42,3 mm, con «Hexagonal M8x50», el precio, el código de
  barras de la caja (o el código) y el pie de siempre. Lo que va por kilo dice «· el kilo».
- Probado en local con la hoja de verdad exportada de Drive (390, 320, 860, 1280, 1366 y 1920 px, y la tableta) y con el código
  de la tienda (no ve nada de esto). **Sin probar**: la lectura de la hoja por el Apps Script en Railway y las etiquetas en papel.
- **Clips negros de vigueta** (Andrés confirmó la foto): son el «clip de suspensión» SU-CL de Index (SUCL04, ala de 4-10 mm, y
  SUCL10, de 10-15). Comprados a Caminoval en 2022 y 2023 (facturas 079310 y 083352, anteriores a las 67 leídas; salieron
  buscando en el correo «clip de suspension»): grupo «Clip de vigueta (clip de suspensión)» en Abrazaderas, coste de 2023.
  Lo que no salga en las facturas desde 2024, buscarlo en el correo por el nombre que le da Index.
- **La etiqueta verde de la balda lleva el IVA** (Andrés, 20/11/2026): los 112 precios de etiqueta están bien como están.
  Dejan de media un 82 % sobre el coste; cinco quedan por debajo del 20 % (hexagonal M8x45, arandela ancha M18 y M20, cuello
  cuadrado M8x90, inox M8x50): dicho a Andrés.
- **Abarcones**: el «de 8» de la factura es **métrica 8**. Andrés tiene tres medidas (cree que 1¼″, 1½″ y 2″; lo confirma cuando
  ordene esa estantería). Los 10,50 € de la factura 097650 (3 unidades) parecen de caja o bolsa, no de una pieza: el precio
  calculado de esa fila no vale hasta saber cuántos trae. Cuando diga las medidas, rehacer el grupo entero.
- Pendiente: hay ~100 precios calculados que quedan por debajo de la medida anterior (mezcla de etiqueta y calculado): se
  arreglan poniendo el de la balda.
- **En la tableta también dice «En pruebas · solo Andrés» (23/11/2026)**: Andrés la vio en la tableta «como publicada». El servidor
  solo la manda con su código (`resumen` / `_prov`; comprobado en local: con el de la tienda ni sale ni se abre), así que esa tableta
  tiene puesto el código de Andrés; lo que faltaba era la marca, que solo salía en `/tarifas`. Ahora `MostradorPage` la pone en la
  tarjeta de la portada y bajo el título (`mo-pruebas`, de `en_pruebas` de la lista). Si no la quiere en la tableta: entrar allí con
  el código de la tienda.

## Mostrador: tarifas en la tableta (14/10/2026; encargado y tienda desde el 19/10/2026)
- Tableta junto al ordenador de ventas: buscar con el dedo y ver el precio en grande para pasarlo a TreyFACT.
  `/mostrador` (`pages/MostradorPage.tsx` + `mostrador.css`), a pantalla completa y sin el menú (`AppShell` en `App.tsx`;
  admin y tienda; Manolo no la tiene). En el menú: Mostrador → «Tarifas en la tableta», **solo en tabletas** (Andrés, 23/10/2026:
  en el móvil y el ordenador no sale): `soloTableta` en `navGroups` + `esTableta()` de `lib/dispositivo.ts` (puntero táctil o iPad,
  y lado corto ≥600 px). La dirección `/mostrador` sigue abriéndose en cualquier aparato.
- Lee todas las tarifas al entrar (búsqueda al instante; lo más parecido arriba: código exacto, luego lo que empieza igual).
  Si una no se puede leer (hoja sin compartir, Drive caído), las demás siguen: aviso en la portada «No se pudo leer la tarifa
  de…» con «Reintentar», y al entrar en esa sale su error (`fallidas`, `Promise.allSettled`). Antes se quedaba toda la tableta en error.
  Reutiliza lo exportado de `TarifasPage.tsx` (`buscar`, `seccionesDe`, `medidasDe`, `Foto`, `cache`…), vista nueva de familias.
- Horizontal (≥900 px): navegación a la izquierda y panel fijo a la derecha (precio con IVA enorme y el sin IVA debajo para
  TreyFACT, €/m, código; hasta el 15/10/2026 el enorme era el sin IVA);
  vertical: el panel sube desde abajo. Todo tocable ≥56 px. Estado en la dirección (`p`, `f`, `m`, `q`, `r`) para que «atrás» funcione.
- Coste y margen tapados por defecto (el cliente ve la tableta): botón del ojo (`cfMostradorCoste`, sessionStorage).
- «Apuntado»: lista del cliente de delante con cantidades, casilla para tachar lo ya pasado a TreyFACT y total (con IVA, y debajo sin IVA); se queda en la
  tableta (`cfMostradorLista`), «Borrar lista» con deshacer. «Lo último que miraste» en la portada (`cfMostradorRecientes`).
- **Cantidad tocando la foto (16/10/2026, Andrés)**: cada toque en la foto del artículo suma 1 a lo apuntado (dos toques, dos), con el
  número grande encima y «Quitar uno»; sin aviso por toque. El palé completo (ladrillos) se apunta igual en su botón (línea `ref#pale`,
  precio del palé). Para muchas piezas o decimales, «Escribir otra cantidad» abre el campo de antes. La foto sale también en vertical.
- Pantalla siempre encendida (Wake Lock) y botón de pantalla completa donde el navegador lo permite.

## Órdenes de carga desde el albarán de TreyFACT (desde el 13/10/2026, para todos: admin y tienda)
- Forma de trabajo: el albarán se hace en TreyFACT (valorado o no) → se sube en «Albaranes de venta» → o se firma en la
  tienda, o «Al camión» (`components/AlCamion.tsx`: `AlCamionModal` elige viaje nuevo o uno en preparación;
  `ElegirAlbaranes` desde «Nueva carga» y «Añadir albaranes» en la orden). Ya **no** hay foto de la libreta en la
  interfaz (decisión de Andrés); el endpoint `/api/cargas/leer` sigue para las órdenes antiguas.
- `POST /api/cargas/desde-albaranes` {ids, orden_id?}: lee los materiales del PDF con `services/albaran_lineas.py`
  (texto del PDF → IA; solo código, cantidad, unidad y descripción; nunca precios) y crea una entrega por albarán
  (`EntregaCarga.albaran_id`, `LineaCarga.codigo`). Un albarán solo puede ir en una orden.
- Al firmar la entrega, la misma firma pasa al albarán (`firmas.firmar_desde_entrega`): queda «firmado» y archivado por
  cliente. «Repetir la firma» lo devuelve a pendiente (no si está facturado). La hoja lleva «Albarán S-…» y los códigos.
- Si se sube otra versión de un albarán que va en una carga, la entrega avisa y sale «Volver a leer el albarán»
  (`POST /api/cargas/entregas/{eid}/releer`). No se puede borrar un albarán que va en una carga sin firmar.
- «Por pasar a TreyFACT» solo queda para las entregas antiguas de la libreta (sin `albaran_id`).
- `GET /api/firmas` devuelve `carga_id` / `carga_estado` de cada albarán (`con_carga`).
- Desde el 13/10/2026 lo usa toda la tienda (backend `_acceso` en `api/cargas.py`: admin y tienda; reparto con su lista).
  El «Al camión» antiguo (`reparto_at` en albaranes) ya no se ofrece; lo que ya estuviera en el camión sigue en el móvil de Melchor.
- Enviar a Melchor es opcional: si la lleva otro, se carga y se firma desde la propia orden.

## Órdenes de carga → Melchor
- Andrés prepara la orden en `/cargas/:id` y pulsa «Enviar a Melchor» (`POST /api/cargas/{id}/enviar`, campo
  `enviada_at`; «Retirar» la quita). Le llega un aviso push y le sale en su Inicio («Para cargar»,
  `components/CargasReparto.tsx`, `GET /api/cargas/para-cargar`), y abre `/reparto/cargas/:id` (misma página con `reparto`).
- Melchor solo puede: ver las enviadas, marcar cargado, firmar, poner la foto y ver la hoja (lista `_REPARTO` en
  `app/api/cargas.py`). Al firmar le llega un aviso a Andrés.
- Lo ya entregado y firmado desaparece de su Inicio (antes se quedaba 18 h como «carga entregada» y parecía pendiente;
  `para-cargar` lo sigue devolviendo y el Inicio dice «Todo entregado»). Si Melchor firma un albarán desde «Firmar otro
  albarán de la tienda» y ese albarán va en una de sus órdenes, la entrega queda cerrada con esa firma
  (`cargas.cerrar_por_albaran`, desde `firmas._firmar` con rol reparto). Lo firmado en la tienda **no** cierra la entrega
  (se puede firmar en el mostrador y llevarlo después): si no se va a llevar, quitar la entrega de la orden.
- «Listo para llevar» (`PUT /api/cargas/entregas/{eid}/lista`, campo `lista_at`): al acabar de cargar se confirma y la lista
  queda bloqueada (el servidor rechaza cambios de líneas con 409); solo entonces sale «Firma del cliente». «Desbloquear
  para cambiar» lo deshace. Vale sin cobertura (tipo `lista` en `lib/offlineCargas.ts`). Igual para todos los roles.

## Entregado sin firma (no estaba el cliente) — 31/10/2026; para todos desde el 04/11/2026
- En la firma de la entrega (`FirmaModal` de `CargasPage`), arriba: «Firma el cliente» | «No está el cliente». Para todos,
  Melchor incluido (`SIN_FIRMA_PARA_TODOS = true` en `CargasPage.tsx`, decisión de Andrés 04/11/2026). Novedades `2026-11-04`.
- Sin firma: dónde se dejó (En la obra / En el garaje o almacén / Con un vecino o familiar + nombre / En otro sitio + texto),
  **foto obligatoria** y la ubicación del móvil si la da. `POST /api/cargas/entregas/{eid}/sin-firma` (form: foto, sitio,
  quien, otro, hecho_el, ubicacion, cargadas). Campos `sin_firma`, `ubicacion`, `whatsapp_at`, `whatsapp_error` en
  `entregas_carga` y `sin_firma` en `client_delivery_notes`.
- La entrega queda «entregada» con `firmado_por` = el nombre de quien lo recoge o «Sin firma». La hoja lleva el sello rojo
  «SIN FIRMA DEL CLIENTE» y la foto. El albarán de TreyFACT queda `firmado` (para archivarlo y facturarlo) con el sello
  (`firma_service.sello_sin_firma`) en el hueco de la firma y la foto en una página al final; en la app sale «Sin firma».
- «El cliente está aquí: que lo firme ahora» (albarán) = `anular-firma`, permitido aunque la carga esté entregada si es sin
  firma: el albarán vuelve a «Por firmar» y la hoja de entrega no se toca. «Deshacer la entrega» en la orden = `anular-firma` de la entrega.
- Sin cobertura: va en la cola de firmas (`FirmaCargaEnCola.sinFirma`, png vacío, foto obligatoria).
- **WhatsApp de la empresa — aparcado (Andrés, 04/11/2026)**: la coexistencia exige un proveedor oficial (p. ej. 360dialog, ~49 €/mes)
  y deja sin funcionar el WhatsApp de Windows; tampoco quiso el botón manual «Avisar por WhatsApp». El código se queda apagado.
  Si se retoma con 360dialog, cambiar la dirección y la cabecera de la API (`D360-API-KEY`). (`services/whatsapp_service.py`): al entregar sin firma manda al móvil del cliente (el de la entrega
  o el de su ficha `client_contacts`; solo móviles 6/7) la plantilla de Meta con la foto. Apagado mientras no haya en Railway
  `WHATSAPP_TOKEN` y `WHATSAPP_PHONE_ID` (opcional `WHATSAPP_PLANTILLA`, por defecto `entrega_sin_firma`, y `WHATSAPP_IDIOMA`, `es`).
  El número de la oficina va por «coexistencia» (sigue en la app WhatsApp Business). Texto de la plantilla en el docstring
  del servicio. Reintento: `POST /api/cargas/entregas/{eid}/whatsapp` (botón «Reintentar» en la orden si falló).

## Vencimientos de facturas (Andrés; Manolo solo los ve)
- El script de facturas (Apps Script de la cuenta de Andrés, «FacturasAutomaticas») lleva un archivo extra
  `tools/vencimientos-facturas.gs`: cada hora lee las facturas nuevas de «FACTURAS PARA GESTORIA», apunta los
  plazos en la pestaña «Vencimientos» de «Log Facturas» y los manda a `POST /api/vencimientos/importar`
  (cabecera `X-Clave` = `VENCIMIENTOS_CLAVE` de Railway; ruta libre de sesión en `main.py`).
- `GET /api/vencimientos` solo admin. Inicio (`VencimientosCard`): hoy, mañana y pasado (los viernes hasta el lunes) y las
  grandes que se acercan; al tocarla lleva a `/vencimientos` (`VencimientosPage`, «En pruebas», `GET /api/vencimientos/detalle`):
  resumen, semanas, día a día (próximos / ya cargados), meses, aviso de grandes, por proveedor, últimas recibidas y sin fecha.
  Piezas comunes en `components/VencComun.tsx`. Aviso rojo si el script lleva >50 h sin mandar (`atrasado`), lecturas raras
  («Para revisar», `revisar()`: vence antes de la factura, a más de 6 meses, sin importe, plazos que no suman) y tocar una
  semana filtra «Día a día».
  Sin botón de pagado: se pagan solas por el banco. Aviso push a Andrés a las 9 si algo vence.
  También: barras de lo que se carga cada semana (5 semanas), aviso anticipado de facturas grandes (umbral y días en
  `venc_ajustes`, se cambian desde el engranaje de la tarjeta; push una sola vez por factura, `venc_avisos`) y
  pendiente por proveedor con su forma de pago y a cuántos días suele vencer.

## Diseño nuevo «En pruebas» (4/11/2026, solo Andrés)
Ideas de Roberto Jirón (jiron.design) y sus 10 heurísticas; informe en el proyecto (`claude/repaso-diseno-2026-11-04.md`).
`lib/diseno.ts` pone la clase `dz` en `<html>` (`disenoNuevo()`: admin y `cfDiseno` ≠ `no`; interruptor «Diseño nuevo» en
`MenuCuenta`); estilos en `diseno.css`, todos bajo `html.dz`. Reglas: un botón fuerte por pantalla (en listas y tarjetas,
botón claro); estados verde = hecho, ámbar = pendiente, rojo = falla, gris = informativo (sin azules ni morados); texto a la
izquierda. Cambios: pestañas elegidas en verde claro, botones de Reparaciones y WhatsApp/Correo del albarán firmado claros,
«Por terminar» ámbar, marcas de venta hechas en verde, cabecera de Tarifas blanca, rótulos de Inicio debajo del dibujo
(`AccesoPegatina`), buscadores con texto corto. Para todos: `DISENO_NUEVO_PARA_TODOS = true`.

## Repaso general (15/10/2026, publicado ese día)
Informe completo en el proyecto de claude.ai (`claude/repaso-app-2026-10-15.md`). Andrés pidió dejar como estaban el botón
único de «Subir albaranes» (compra/venta separados) y qué precio manda entre tarifas y «Consultar precio» (casi no se usa).
- **Precios**: el PVP sin IVA se saca ahora del PVP con IVA ya redondeado (`margin_service.calculate_pricing`), así la etiqueta
  y TreyFACT dan lo mismo (antes podía salir 4,25 € en la etiqueta y 4,30 € en TreyFACT). Redondeo «hacia arriba» sin el fallo
  de coma flotante (0,15 → 0,20). Arreglo puntual `precio_v2` en `database.py` para los artículos ya guardados.
- **Códigos ART**: los inventados por la IA (ART-0001…) chocaban entre albaranes; ahora `ART-<albarán>-<n>` (`codigo_unico`)
  y arreglo puntual `codigo_v2`.
- **Albaranes de compra**: el mismo archivo subido dos veces devuelve el que había (`huella` sha256, `repetido` en la
  respuesta; la app avisa «ya estaba subido»). Errores de la IA en español (`LecturaError`, `mensaje_para_persona`),
  4 reintentos, salida de 16 000 tokens y texto del PDF hasta 60 000 caracteres. Drive: `drive_proveedor.repasar` reintenta
  cada 30 min los leídos sin copia.
- **Firma de entrega y albarán cambiado**: si se sube otra versión de un albarán que va en una carga sin entregar, la entrega
  queda `albaran_cambiado`; al firmar, la firma no pasa sola al albarán nuevo y en el albarán sale «Pasarle la firma de la
  entrega» (`POST /api/firmas/{id}/firma-de-entrega`). **Anular la firma** (`POST /api/firmas/{id}/anular-firma`): no si está
  facturado ni si va en una carga ya entregada; está en «Más opciones» del albarán.
- **Quién firma**: botones con los nombres que ya firmaron para ese cliente (`firmantes`) en el albarán y en la firma del camión.
  En la firma del camión el nombre del cliente sale ya puesto (Andrés lo quiere así: Melchor no escribe nada; el mismo
  15/10/2026 se probó vacío y se volvió atrás); los botones sirven para poner a una persona. Materiales plegados y botones
  siempre a la vista; los avisos («Falta el nombre…») salen en la barra fija de «Firmar».
- **Sin cobertura**: la cola de cargas ya no pierde nada (401/403/5xx esperan; 404/409 avisan con «Reintentar» o «Quitar y
  volver a firmar»); el service worker baja todos los trozos de la app nueva antes de borrar los viejos (pantalla en blanco
  sin cobertura tras publicar). Pantalla de error propia (`components/ErrorPantalla.tsx`) en vez de la página en blanco.
- **Volver y filtros**: botón «Volver» en la cabecera del móvil en todas las pantallas que no son de la barra de abajo
  (`MobileHeader`, `padreDe`). Albaranes de venta guardan vista, cliente, obra, mes y búsqueda en la dirección: al volver de un
  albarán sigue todo igual, y también la posición de la lista (`ScrollRestoration` por entrada del historial). En el móvil los
  filtros se pliegan tras «Filtrar». La búsqueda no distingue tildes ni ñ y busca cada palabra por separado.
- **Números**: `numES`/`euros` en `lib/texto.ts` (siempre con punto de miles) en toda la app. Tableta: 1,5 ya no se convierte en 15.
  Tarifas: la unidad sale en el título del grupo y ▲/▼ en la evolución; «20» busca la medida entera.
- **Pequeños**: título de la pestaña con lo que hay por firmar, días de vencimientos plegados en el móvil (salvo hoy), «Llamar»
  en cada entrega, aviso al cerrar un pedido o reparación a medio escribir, Intro pasa a la siguiente línea del pedido,
  botones de estado sin doble toque, códigos nuevos de 6 caracteres como mínimo (los de antes siguen valiendo), vencimientos que no rechazan el lote entero por
  un importe raro, aviso de las 9 una vez al día, sin modo oscuro a medias (`color-scheme: light`), textos sin jerga
  («Leído», «Leyendo…», «No se leyó», errores sin números de servidor). Manolo: si los vencimientos no se actualizan, «Avisa a Andrés».
- **Versión nueva**: `NuevaVersion` recarga sola si está en Inicio (`/`, `/reparto`, `/mostrador`), sin tocar nada 2 min,
  sin ventanas abiertas, sin escribir, sin pantalla completa y sin nada en las colas; si no, sale la barra como antes.
- Rutas desconocidas llevan a Inicio.

## Para todos (13/11/2026, decisión de Andrés)
- Pasados a toda la tienda: diseño nuevo (`DISENO_NUEVO_PARA_TODOS = true`, ya sin interruptor en el círculo), albaranes de venta nuevos (`VENTAS_NUEVA_PARA_TODOS = true`) y Pedidos/Reparaciones nuevos (`ENCARGOS_NUEVO_PARA_TODOS = true`). Vencimientos sigue solo para Andrés. Pendiente: borrar las pantallas viejas (auditoría I6).

## Números del menú (25/12/2026, Andrés: «con una orden de carga no sale el +1, y otros salen mal»)
- Los cuenta el servidor: `menu` en `GET /api/dashboard/stats` (`ventas`, `cargas`, `pedidos`, `reparaciones`). **Cuentan lo que le toca
  hacer a la tienda, no todo lo abierto**: ventas = por firmar; cargas = en curso (lo mismo que la pestaña «En curso»); pedidos = avisar al
  cliente + por pedir; reparaciones = avisar + por llevar al taller (los apartados naranja y azul). Lo que espera al proveedor o está en el
  taller no cuenta. Albaranes de compra, sin número a propósito (pueden estar semanas por colocar y sería un número fijo).
- Se ponen al día al guardar cualquier cosa (`cf-datos-cambiados`, lo lanza el interceptor de `api/client.ts` en todo lo que no es GET),
  al volver a la pestaña y cada minuto si se ve (antes, solo cada minuto).
- Dónde sale: `.bottom-badge` (móvil) y `.sidebar-badge` (menú estrecho) van en la esquina del icono, sin taparlo; hasta 99+ en todas partes.
- Pruebas: `backend/tests/test_menu.py`.
- De paso: el «Pedidos sin completar» de Inicio no contaba los ya pedidos; el menú cabe en 1366×768; la búsqueda de Tarifas va en la
  dirección (`?q=`, `useBusqueda`) y ya no se borra al volver de una ficha.

## Inicio nuevo «En pruebas» (25/12/2026, solo Andrés; parte de la actualización de 2027)
Dirección **A · Tablón** que Andrés eligió el 16/11/2026 (lienzo «Rediseño Casa Fonso · tres direcciones»), dentro de la app y con la letra de
la marca. `lib/inicioNuevo.ts` (`INICIO_NUEVO_PARA_TODOS = false`; al pie, «Volver al de siempre» / «Probarlo», clave `cfInicio`),
`pages/InicioNuevo.tsx` + `inicio-nuevo.css` (`ih-*`), datos en `GET /api/dashboard/hoy` (una sola petición; ya no baja la lista entera de albaranes).
- «Hoy hay N cosas pendientes»: una fila por cosa, con qué hacer, de quién y un botón (en el móvil, la fila entera). Con uno solo se abre
  directo su ficha. En rojo y arriba solo lo que corre: **pedidos con retraso** (nuevo: pasada la fecha en que tenían que llegar) y, desde el día 10,
  lo de otros meses sin facturar. 6 filas y «Ver N más».
- Buscador de precios arriba → `/tarifas?q=`. Botones de apuntar (albarán para firmar, pedido, reparación) y quién está hoy.
- Plan de la actualización: `claude/actualizacion-2027.md` en el proyecto de claude.ai.

## Publicar
- Railway despliega desde la rama **`claude/invoice-ocr-processing-app-1LgBH`**.
  Publicar = `git push origin HEAD:claude/invoice-ocr-processing-app-1LgBH`.
  Subir a otra rama NO publica nada.
- Antes de publicar: `npx tsc --noEmit -p frontend` y `npm run build` sin errores, y prueba en local.
- Cambios grandes o dudosos: enseñar antes a Andrés (vídeo o capturas) y publicar con su ok.

## Pedidos y Reparaciones nuevos (5/11/2026, «En pruebas», solo Andrés)
- Opción B elegida por Andrés: dos pantallas separadas con la misma forma. `lib/encargosNuevo.ts` (`ENCARGOS_NUEVO_PARA_TODOS = false`),
  piezas comunes en `components/Encargos.tsx`, páginas `PedidosNueva.tsx` / `ReparacionesNueva.tsx`, estilos `pages/encargos.css` (`enc-*`).
  `OrdersPage`/`RepairsPage` eligen versión. Sin pestañas: secciones por lo que toca (Avisar al cliente · Por pedir / Por llevar al taller ·
  Esperando / En el taller · Para recoger) y lo terminado plegado (5 + «Ver más»). En el ordenador, apartados uno debajo de otro
  (6/11/2026, opción A: las 4 columnas quedaban desiguales) y desde 900 px cada pedido/reparación en UNA línea con columnas fijas
  quién · qué · cómo va · botón (`.enc-fila` en grid, `.enc-fila-txt` `display: contents`); las casillas en una fila de 4 desde 700 px.
  En «cómo va», lo importante delante («Retrasado 4 días · Hierros Santander»), así no se corta.
  Una acción por fila con «Deshacer». Por pedir se agrupa por proveedor («Pedidos los N»); en el taller, por taller.
- Alta rápida: cliente con autocompletado (rellena el teléfono), «qué hay que pedir» uno por línea con la cantidad delante
  (`leerLinea`), proveedor, «Ya lo he pedido»; lo demás en «Más datos». Reparación: cliente, máquina, marca/modelo, qué le pasa, taller.
- Formularios por bloques numerados (6/11/2026, Andrés: «demasiadas cosas, mucho barullo»): al apuntar SOLO quién, qué y a dónde
  (`EncBloque`, `EncElegir` = botones con los más usados + «otro», `EncNota` = «+ Añadir una nota»). Sin fechas ni presupuesto:
  la fecha se pone sola y lo demás se pide en la ficha en el paso en que se sabe (pedido esperando → «¿Cuándo llega?» con `EncCuando`;
  reparación en el taller → «¿Te dieron presupuesto?» y «¿Cuándo estará?»). «Editar» también por bloques, con las fechas plegadas.
- Apartados más visibles (6/11/2026, Andrés: «se ve muy poco el título de cada sección, resalta más el pedido»): cada apartado es un
  bloque (`enc-sec`) con cabecera, icono y número grande (los tonos ámbar/gris/verde de ese día se cambiaron por un color por apartado, abajo).
  Arriba, cuatro casillas con el número (`EncResumen`; al tocar baja al apartado), también en el ordenador. 5 por apartado y «Ver 5 más · quedan N» (`EncSeccion` con `children(limite)`;
  `recortarGrupos` para los agrupados por proveedor/taller; con búsqueda, todos).
- **Un color por apartado (opción B, 6/11/2026, Andrés: «que varios tengan el mismo amarillo no me convence»)**: naranja = avisar al
  cliente, azul = por pedir / por llevar al taller, morado = esperando / en el taller, verde = para recoger; rojo solo «retrasado».
  Solo en el círculo del icono (`enc-ci`) de casillas y cabeceras, fondo blanco; el mismo color en la etiqueta de estado de la ficha
  y en los pasos de la línea de tiempo (`EncColor`, `enc-c-<color>` define `--c`, `--c-claro`, `--c-osc`). Es una excepción
  aceptada por Andrés a la regla de colores del diseño nuevo (sin azules ni morados): aquí el color dice el apartado, no si va bien o mal.
- Backend: `repairs.taller` (nuevo) y la lista de pedidos trae `received_date`, `resumen` (artículos) y `notes`.
- Fichas nuevas (`PedidoFicha.tsx`, `ReparacionFicha.tsx`; `OrderDetailPage`/`RepairDetailPage` eligen versión): cabecera (cliente, teléfono, estado),
  tarjeta «lo que toca ahora» con un botón grande y «volver un paso atrás», línea de tiempo con fechas (a la izquierda en el ordenador),
  datos para leer y «Editar» en ventana (todas las fechas de la reparación en «Fechas»). «Ya le avisé de otra forma» apunta el aviso sin WhatsApp.

## Patatas de siembra (16/12/2026; **para toda la tienda desde ese mismo día**)
Todos los años los clientes encargan sacos por variedad; se pide todo junto al proveedor y se cobra cuando vienen a por ellas.
Por eso va aparte de los pedidos normales (que son cliente a cliente): pestaña dentro de Pedidos (`EncPestanas`), ruta
`/pedidos/patatas`, `pages/PatatasPage.tsx` + `patatas.css`, datos en `lib/patatas.ts` (`PATATAS_PARA_TODOS = true`; en el servidor,
admin y tienda; Melchor y Manolo no). Aviso en Novedades `2026-12-16`.
- Servidor: `api/patatas.py`, tablas `patata_encargos`, `patata_lineas` (sacos, `llevado_at`, `cobrado`) y `patata_variedades`
  (por campaña: sacos ya pedidos al proveedor y precio del saco con IVA). Campaña = año de siembra; desde septiembre, la siguiente.
- Arriba, sacos por variedad (encargados · pedidos · por pedir · por llevar), «Copiar la lista» y «Ya están pedidos»: lo que se encargue
  después vuelve a salir como «por pedir». Debajo, «Se las llevaron sin pagar», «Por llevar» y, plegado, lo terminado.
- «Se las lleva»: se puede llevar solo una parte (las variedades llegan en días distintos) y quedar sin pagar. Al editar, las
  cantidades son lo que queda por llevar; lo ya llevado no se toca. El total solo sale si todas sus variedades tienen precio.
- Variedades: por los albaranes de siembra de Almacenes Blanco de ene.–mar. de 2024 (Baraka 58 sacos, Monalisa 11, Jaerla 8, Spunta 2,
  Desirée 2, Kennebec 1) más Agria; ciclo y uso, de la guía de la patata del SERIDA. Andrés: son esas; queda «Otra variedad» por si acaso.
  **Siempre sacos enteros de 25 kg** (ni kilos ni medios) y sin botón de WhatsApp (Andrés, 16/12/2026).
- Pantalla vacía: `Vacio` con el dibujo `patatas` (saco con brote, en `Pegatinas.tsx`); la foto con cuadrado blanco no le gustaba.
  «Precios» (`PreciosModal`): todos los precios del saco de una vez, también antes del primer encargo. Se recarga al volver a la pantalla.

## Probar en local
- Backend: `DATABASE_URL=sqlite:///ruta/app.db uvicorn app.main:app --port 8000` (desde `backend/`).
  Sin clave de IA en local: simular `carga_service.leer` / extracción si hace falta.
- Frontend: `npm run build && npx vite preview --port 3000` (proxy a :8000), o `npx vite` para desarrollo.
- Sesión: poner en localStorage `cfToken`, `cfRol` (`admin`/`tienda`/`reparto`) y `cfAvisosNo='1'`.
- Probar con Playwright en 390 px, 320 px, 1280×800, 1366×650 (portátil) y 1920×1080; mirar las capturas, no solo que no haya errores.
  También ~860 px de ancho: un portátil de 1080 px con Windows al 125 % se ve así, con el menú plegado (23/10/2026: la cabecera de
  las tarifas en cuadrícula ponía el título letra a letra). En títulos dentro de una fila flex, `overflow-wrap: break-word`, nunca
  `anywhere` (con `anywhere` el título se deja estrechar hasta una letra), y que los botones puedan bajar a otra fila.

## Recibir mercancía · albaranes de compra nuevos (17/11/2026; **para toda la tienda desde el 19/11/2026**)
Andrés: «no lo usamos; quiero usarlo siempre que llegue mercancía». Estuvo «En pruebas» dos días; el 19/11/2026 por la tarde
Andrés pidió pasarlo a todos: `lib/comprasNueva.ts`: `COMPRAS_NUEVA_PARA_TODOS = true` (Patricia y Oscar ven la lista y la
pantalla nuevas; «Ajustar la impresora» de las etiquetas sigue solo para Andrés; Novedades `2026-11-19`). Donde más abajo pone
«solo Andrés» o «es lo que ve el resto», ya no: la tabla de siempre queda sin enlace. Con la marca, `/documento/:id` es `pages/RecibirPage.tsx` (estilos `pages/recibir.css`, clases `rc-*`
y `esc-*`); la tabla de siempre (`DocumentPage`) queda en `/documento/:id/tabla` («Más opciones → Tabla completa») y es lo que
sigue viendo el resto. Decisiones de Andrés: etiqueta **para la balda**; fuera el aviso al cliente y «falta/roto»; Excel, listín
y TreyFACT escondidos en «Más opciones»; cambiar el PVP rápido y poder **mantener el que ya hay en la tienda**.
- **Lectura (esto sí cambia para todos al publicar)**: la IA ve SIEMPRE la página como imagen (`extraction_service.extract_document`
  → `_leer_imagenes`; el texto del PDF va solo de apoyo). Motivo, visto en la carpeta ALBARANES de Drive: los PDF del escáner de la
  oficina (`CCF_*.pdf`) traen un texto reconocido por el escáner con cifras cambiadas («,34» por «8,34», EAN mal, columnas
  mezcladas) y `is_scanned_pdf` los daba por PDF de texto, así que la IA no miraba la hoja; y el proveedor a veces solo sale en el
  logotipo (Genebre se guardó como «FERNANDEZ FERNANDEZ, MANUEL - CASA FONSO»). El prompt dice quién es el cliente (nunca
  proveedor), lleva la lista de proveedores conocidos (`poner_conocidos`), precio por 100/1000, cantidad servida, tasas y portes
  fuera de los artículos. **El cuadre se hace en código** (`cuadre`: suma de líneas frente a la base impresa; antes se le
  preguntaba a la IA) y, si no cuadra, se relee una vez diciéndole la diferencia y se queda la lectura que mejor cuadre.
  Sin probar con la IA de verdad (en local no hay clave): solo con respuestas simuladas (`tests/test_compras.py`).
- **Proveedor** (`services/compras_service.py`): `es_propio` (Casa Fonso / Manuel Fernández Fernández / su NIF), `conocidos`,
  `mismo` («CAMINOVAL, S.L.» = «EFECTOS INDUS. CAMINOVAL S.L.»: abreviaturas y palabras genéricas), `resolver_proveedor`.
  `documents.supplier_leido` guarda lo que leyó la IA; si la tienda cambia el proveedor, `aprender` lo apunta en la tabla
  `proveedor_alias` y la siguiente lectura sale ya corregida. `PUT /api/documents/{id}` no deja poner Casa Fonso de proveedor.
- **Compra anterior** (`compras_service.recepcion`, `GET /api/compras/{doc_id}`): cada artículo se empareja por EAN (de cualquier
  proveedor), por código dentro del mismo proveedor (en cualquiera de sus formas de escribirlo) o, si no trae código, por
  descripción idéntica; solo con compras de fecha anterior. Estados `nuevo / igual (<0,5 %) / sube / baja`, PVP que tenía,
  historial (6). `heredar` (al terminar de leer): copia el EAN ya escaneado y, si el coste es igual, el PVP puesto a mano.
  El aviso viejo `catalog.price-alerts` sigue en la tabla de siempre.
- **PVP a mano**: `articles.pvp_fijo` (con IVA). Manda sobre margen y redondeo (4,32 € se queda en 4,32 €, antes subía a 4,35);
  `aplicar_pvp_fijo` en `recalc_article`. `PUT /api/articles/{id}` con `pvp_fijo: null` vuelve al calculado; cambiar el margen lo quita.
- **Código de barras con la cámara** (`components/EscanerCodigo.tsx`, zxing, cámara trasera por `facingMode`): se queda abierto y
  va pasando por los artículos sin código; solo acepta EAN/UPC con su dígito de control y avisa si ya lo tiene otro artículo. En el
  ordenador, el cuadro de abajo (lector de mano o tecleado). Andrés lo probó con el móvil el 17/11/2026: la cámara lee bien, pero
  tras guardar pasaba al artículo siguiente, seguía viendo el mismo código y avisaba «ese código ya lo tiene…». Arreglado: un código
  cuenta una sola vez mientras la cámara lo siga viendo (vuelve a contar si deja de verlo 2,5 s); si es el recién guardado, aviso
  verde «ese es el que acabas de guardar»; el nombre parpadea al cambiar de artículo; y botón «Es el mismo producto: ponérselo
  también» para el mismo producto en dos líneas (`recienGuardado`, `ponerCodigo` en `RecibirPage`).
- **Etiquetas de balda** (`label_service.generate_shelf_labels_pdf`, `GET /api/compras/etiquetas?ids=&inicio=`): folios Printation
  1367564 de 12 pegatinas de **97 × 42,3 mm** (2 × 6, sin separación; 8 mm a los lados y 21,6 mm arriba y abajo; medida de la caja,
  márgenes calculados, no medidos sobre el folio). El tejado verde del logotipo arriba a la derecha (`assets/logo-tejado.png`; opción A elegida por Andrés el 17/11/2026 frente al logotipo entero y al tejado delante del nombre, que sigue en el código como `marca="titulo"`), nombre, precio grande, código de barras vectorial (EAN o Code128 del
  código), pie con Ref., coste en clave y mes. `inicio` = primera pegatina libre (se recuerda en `cfEtiquetaSiguiente`). Hoja de
  prueba `GET /api/compras/etiquetas/prueba` y ajuste en mm (`app_settings.etq_dx/etq_dy`, `PUT /api/compras/ajuste-etiquetas`,
  solo Andrés). Por defecto salen marcados para etiqueta los nuevos y los que cambian de PVP. La pantalla «Etiquetas» antigua
  (100 × 50) no se ha tocado.
- **Diseño nuevo de la etiqueta de balda: «diagonal verde» (24/11/2026, para todos; Andrés lo eligió tras muchas vueltas en el
  lienzo «Etiquetas de balda» de claude.ai y pidió ponerlo ya)**. `label_service._etiqueta_balda`: bloque verde oscuro `#114E2C`
  cortado en diagonal con el precio en blanco (euros grandes, céntimos y € pequeños; con tres cifras o más encoge todo a la vez),
  pastilla verde clara con **cómo se vende** («POR UNIDAD», «POR KILO»…) e «IVA incluido»; a la derecha la descripción grande
  (hasta 3 renglones, la letra más grande que quepa; las medidas «20 x 100» no se parten) y el tejado del logotipo, pequeño y en
  verdes apagados, en la esquina (va en vector, `_TEJADO`; ya no usa `assets/logo-tejado.png` ni el parámetro `marca`); abajo, código
  de barras (EAN dibujado a mano con sus números debajo; si no hay EAN, Code128 del código), «CÓDIGO» y, debajo, el coste en clave
  con el mes (sin la palabra «coste»: lo ve el cliente). Medidas en «px» de un lienzo de 734 × 320 (`k = ancho / 734`). Letra
  **Barlow** (Condensed ExtraBold, Semi Condensed Bold, Bold, SemiBold, Medium) en `backend/app/assets/fonts/` (licencia OFL,
  recortadas a latín con `pyftsubset`); si faltan, sale con Helvetica. Lo que la letra no tiene se cambia (`_apto`, `_CAMBIOS`).
  **Cómo se vende**: `it["venta"]` (ud, kg, m, saco…; `_venta`). Las etiquetas desde las tarifas la mandan (`ud_venta`), y por eso
  el nombre ya no lleva « · el kilo». **Las de los albaranes de compra no la llevan** (el artículo no guarda en qué unidad se
  vende): salen sin pastilla; no se inventa «por unidad». Pendiente si Andrés lo quiere: poder decirlo en «Recibir mercancía».
  Descartado por Andrés por el camino: amarillo, el tejado grande, el tejado repetido de fondo o en cadena, el logotipo entero.
  Probado mirando el PDF (ReportLab 4.2.5); **sin probar en papel**: el verde gasta tinta y, si la impresora se desvía más de
  ~2 mm, se recorta algo del bloque (nunca letras).
- **Corregir una línea mal leída sin salir de la vista sencilla** (17/11/2026; Andrés: cambiar un precio mal leído en el móvil era
  lioso y desde la tabla no sabía volver): el coste es tocable (lápiz) → `HojaLinea` con lo que dice el papel (artículo, cantidad,
  precio, descuentos «30+10»), el importe de la línea y el coste en vivo, y «quitar esta línea». El aviso «las cuentas no cuadran»
  se calcula en vivo (suma de líneas frente a `base_imponible_doc`) y se va solo al corregir. En la tabla completa, el botón de
  arriba es «Volver a la vista sencilla» (también en el móvil, donde antes no había botón) y `padreDe` lleva allí.
- **Tercera vuelta de Andrés (17/11/2026, tarde)**: (1) **«Pasar a TreyFACT» quitado para todos** («ya no lo vamos a utilizar»): fuera
  de `DocAcciones` (tabla de siempre) y de la vista nueva; el endpoint `/api/export/treyfact` sigue, sin botón; el de Catálogo no
  se ha tocado. (2) **«Más opciones» es un botón «⋯» en la barra de abajo** que abre una hoja (antes era un desplegable al final de
  la página y en el móvil quedaba tapado por la barra). (3) **La tabla completa ya no se ofrece** en la vista nueva (la ruta
  `/documento/:id/tabla` sigue viva, sin enlace; es lo que ve el resto hasta que pase a todos): lo que solo estaba allí se pasó a la
  vista nueva → «Añadir una línea que falta» (`HojaLinea` sin artículo), IVA por línea (21/10/4/0) y pronto pago en «Datos del
  albarán» (recalcula todas las líneas). Sin pasar: márgenes de varios a la vez y «Comprobar con el lector». (4) **Ordenador
  (≥1000 px, `useAncho`): lista en columnas**, una línea por artículo (`filaPc`, tabla `rc-tabla`: precio · artículo · cant. · coste ·
  precio de venta · código de barras · etiqueta), con los botones arriba a la derecha del título en vez de la barra de abajo
  («con fichas solo cabían 4 o 5»); a 1366×768 entran 9. Por debajo de 1000 px, fichas y barra como en el móvil.
- **Cuarta vuelta (18/11/2026): subir un montón a la vez y que cada uno quede guardado en su carpeta.** Andrés escaneaba los
  albaranes y los metía a mano en la carpeta del proveedor (los que no se etiquetan no pasaban por la app); ahora quiere pasarlos
  todos por aquí «con la certeza de que ya está» y colocarlos otro día.
  - *Para todos (servidor)*: las lecturas van **de tres en tres** (`_cola()` en `api/documents.py`; el resto espera en `uploaded` =
    «En cola»; todas a la vez chocaban con el límite de la IA). **Lo que no se consigue leer también se guarda en Drive**, en
    «_Pendientes de clasificar» como `AAAA-MM-DD_Sin leer_<archivo del escáner> (<id>).pdf`, y `repasar` reintenta también esos.
    **Los nombres ya no se pisan** (`drive_proveedor.nombre_sin_pisar`: Drive sustituye el archivo si hay otro con el mismo nombre, y
    la hoja 2 escaneada aparte borraba la hoja 1; el segundo lleva «(2)»). Si se corrige a mano proveedor, número o fecha
    (`PUT /api/documents/{id}`), la copia de Drive se vuelve a guardar en su sitio. `reprocess` da 409 también si está en cola.
  - `GET /api/documents` trae `drive_estado` (`ok | sin_carpeta | sin_leer | guardando | falta`; null = albarán de antes de la copia
    o Drive sin configurar), `drive_carpeta` y `gemelo_id` (`_gemelos`: mismo proveedor, mismo número sin puntos ni ceros delante y
    misma fecha: el escáner saca **un PDF por hoja**, así que la hoja 2 llega como otro albarán, o es el mismo subido dos veces).
    `POST /api/documents/{id}/juntar {con}`: un solo PDF con todas las hojas (en el orden del nombre del escáner), se borra el otro
    y su copia suelta de Drive, y se vuelve a leer entero. `PUT /{id}/distintos {con}` (`documents.distinto_ok`) deja de preguntar.
    `DELETE /{id}?drive=true` quita también la copia de Drive (repetido).
  - *Solo Andrés (`comprasNueva()`)*: `/albaranes` es `pages/AlbaranesNueva.tsx` (+ `albaranes.css`, clases `dn-*` y `sv-*`;
    `HomePage` elige). Pestañas «Por colocar | Todos»; cada fila dice cómo va en Drive («En Drive · CARPETA», «falta elegir la
    carpeta», «sin leer», «guardándose», «sin guardar») y arriba un resumen («Los 9 están guardados en Drive · 1 sin carpeta…»).
    En el ordenador (≥900 px), una línea por albarán en columnas. **«Solo archivar»**: se marcan los que no hay que colocar ni
    etiquetar (gasóleo, portes…) y pasan a terminados de golpe, con Deshacer. Aviso ámbar «Hay otro albarán… ¿Es otra hoja?» (solo
    en el segundo) → hoja con «Son hojas del mismo: juntarlos», «Es el mismo, subido dos veces: quitar uno» y «Son distintos».
    Subir: `components/SubirVarios.tsx`, hasta 40 archivos de una vez, cada PDF un albarán, lista con el avance de cada uno
    («Subido», «Ya estaba subido», el error y «Reintentar los que fallaron»); con varias fotos pregunta «N albaranes distintos» o
    «Un solo albarán de N hojas». Uno solo se abre; varios se quedan en la lista leyéndose.
  - En el historial de compras de cada artículo sale el **proveedor** de cada compra (columna en el ordenador, renglón debajo en
    el móvil) y «· otro proveedor» en ámbar si no es el de este albarán (`otro_proveedor`, por el EAN). `DriveEstado` (dónde está
    guardado, elegir carpeta, reintentar) faltaba en la vista nueva y ya sale en `RecibirPage`.
  - Probado en local con IA y Drive de mentira (8 PDF a la vez: tres lecturas a la vez, cada uno a su carpeta, juntar dos hojas).
    Sin probar con el Drive ni el escáner de verdad. Idea siguiente: crear desde la app la carpeta de un proveedor nuevo (hoy hay
    que crearla en Drive y elegirla una vez; haría falta una acción nueva en el Apps Script).
- **IA de la lectura y aviso de «sin carpeta» (18/11/2026, tarde; Andrés: «al leer imágenes le cuesta leer números»)**:
  - La app usaba `claude-sonnet-4-6` para todo (`settings.claude_model`, `CLAUDE_MODEL`). Ese modelo ve cada imagen como mucho a
    **1568 px** de lado (la API la encoge): un A4 se quedaba en unos 135 ppp y los números pequeños bailaban. Los modelos desde el
    4.7 ven **2576 px**. La lectura de albaranes de compra usa ahora `settings.claude_model_lectura` (`CLAUDE_MODEL_LECTURA`, por
    defecto `claude-sonnet-5-5`); las imágenes van a `LADO_MAX = 2576` y los PDF se pasan a imagen a `PPP_PDF = 220` (un A4 cabe
    justo); las fotos del móvil se comprimen a 2600 px (antes 2400). Si la clave no tiene ese modelo (404/403), `_pedir` lee con
    `claude_model` y no insiste en una hora. `documents.leido_con` apunta el modelo de cada lectura y sale en «⋯ Más opciones»
    («Leído con Claude Sonnet 5.5»): es la forma de comprobar que el cambio ha entrado. El resto de usos de la IA (materiales del
    albarán de venta, correo, ficha de producto) siguen con `claude_model`: son de texto. **Sin probar con la IA de verdad** (en
    local no hay clave): solo con un cliente simulado (`TestModeloDeLectura`). Si sigue fallando con números, probar
    `claude-opus-5-5` en `CLAUDE_MODEL_LECTURA` (el doble de precio por lectura).
  - Albarán que se queda en «_Pendientes de clasificar» (proveedor nuevo sin carpeta, o sin leer): **aviso push a Andrés**
    (`drive_proveedor._avisar_pendiente`, una vez por albarán, etiqueta `compras-drive`, abre el albarán) y renglón en «Para no
    olvidar» de Inicio para todos («N albaranes de compra sin carpeta en Drive», de `drive_estado === 'sin_carpeta'`).
- **Fallo del cambio de modelo y su arreglo (18/11/2026, 18:00)**: al pasar a Sonnet 5.5 **dejó de leerse todo**. En los modelos
  5.x pensar va activado por defecto y la respuesta **empieza por un bloque `thinking` (vacío)**; `_pedir` cogía
  `message.content[0].text`. Lección: antes de cambiar de modelo, leer su guía de migración (platform.claude.com/docs →
  models/…/migration-guide); un cliente simulado que contesta como el modelo viejo no prueba nada. Arreglo:
  `_texto()` lee los bloques **por tipo**; `MAX_SALIDA_NUEVO = 20000` (el límite cuenta lo pensado; no pasar de ~21 000 sin
  streaming) y al final del prompt la línea que recomienda su guía para JSON con varios pasos (`PENSAR`); `stop_reason`
  `max_tokens` o `refusal` y respuesta sin texto cuentan como fallo; `_json_de()` saca el JSON aunque venga con texto delante
  (último objeto entero, probando en cada «{»). **Si el modelo nuevo no puede por lo que sea** (4xx, se corta, sin texto, dos veces
  sin JSON) **lee el de siempre**, y el motivo queda en `documents.leido_nota` (sale en «⋯ Más opciones»: «La IA nueva no pudo
  (…) y lo leyó la de antes»). Saturada (429/5xx) o sin conexión no cambian de modelo. No se manda `thinking`, `temperature` ni
  `effort` (el SDK es `anthropic==0.40.0`, anterior a todo eso; lo que no conoce lo deja pasar). Sin probar con la IA de verdad.
  - **Publicar ya no corta las lecturas**: al arrancar, lo que estaba leyéndose o en cola **se retoma solo una vez**
    (`marcar_interrumpidos` → `reanudar`, `documents.reanudado`; a la segunda queda en error). Arreglo puntual `relectura_ia_v1`:
    los que fallaron desde las 17:45 del 18/11 se releen solos al publicar.
- **«Se queda leyendo y no acaba» (18/11/2026, 22:00)**: era la pantalla, no la lectura. `RecibirPage` solo miraba el estado al
  entrar; tras **«Volver a leer»** se quedaba en «Leyendo el albarán…» para siempre aunque el servidor hubiera terminado (en Drive
  se veía la copia guardada). Ahora mira cada 2 s **siempre que el albarán esté leyéndose o en cola** (`enLectura`).
  **Círculo de progreso** (`components/LeyendoAlbaran.tsx`, clases `ley-*` en `recibir.css`; lo pidió Andrés): el **paso es el de
  verdad** (`documents.lectura_paso`: `preparando` → `leyendo` → `comprobando` si no cuadra y se relee; lo apunta
  `extraction_service._paso` a través de `al_cambiar_de_paso`), el **tiempo lo cuenta el servidor** (`lectura_desde` →
  `lectura_lleva_s`, así no empieza de cero al salir y volver) y el **tanto por ciento es una estimación** con lo que tardan de
  media las últimas lecturas (`leido_segundos` → `lectura_media_s`): rápido al principio, cada vez más despacio, nunca 100 hasta
  que acaba. A los 4 min (o 4 veces lo normal) se pone ámbar y dice que no hace falta esperar. `_con_tope`: una lectura no pasa de
  8 min (`TOPE_LECTURA_S`). «⋯ Más opciones» dice «Leído con … en N s».
- **Repaso del ordenador de la lista nueva (18/11/2026, Andrés: «no vaya a ser que el ordenador quede sin modificar»)**: mirado a
  1280×800, 1366×768, 1366×650, 1920×1080 y 860 px (lista, subir, fotos, avance, «otra hoja», archivar, sin carpeta, sin leer,
  historial, Inicio). Añadido: **se pueden soltar los PDF encima de la lista** sin abrir «Subir albaranes» (`useDropzone` en la
  página con `noClick`; cartel «Suelta aquí los albaranes»; pasan a `SubirVarios` por `iniciales`); «Hacer foto / Elegir fotos»
  solo en móvil y tableta (`sv-movil`: ≤768 px o puntero táctil; en el ordenador abrían el explorador de archivos); **Esc** cierra
  las ventanas y sale de «Solo archivar»; textos de Drive más cortos («En Drive, falta la carpeta», «En Drive, sin leer») porque a
  1280 px se cortaban.
- **Carpetas de Drive: lista al día y crearlas desde la app (19/11/2026)**. Andrés creó en Drive la carpeta de un proveedor nuevo
  y no le salía para elegirla: la lista de carpetas se guardaba 10 min en el servidor y la pantalla nunca la volvía a pedir; además,
  lo que ya estaba en «_Pendientes de clasificar» no se movía solo aunque apareciese su carpeta. Ahora: la lista se guarda 2 min
  (`drive_proveedor`), `guardar` vuelve a pedirla antes de mandar algo a pendientes, y **`recolocar(db)`** mueve los pendientes
  leídos cuyo proveedor ya tiene carpeta (recordada o de nombre parecido, `adivinar`): al arrancar (`recolocar_al_arrancar`), cada
  30 min con `repasar` y al abrir un albarán pendiente (`GET /api/drive/documento/{id}/pendiente` → carpetas frescas, `puede_crear`,
  `sugerido`). En `DriveEstado`: botón **«Actualizar la lista»** y, si el script lo permite, el nombre propuesto
  (`nombre_sugerido`: mayúsculas, sin S.L./S.A.) con **«Crear esta carpeta»** (`POST /api/drive/documento/{id}/carpeta-nueva`
  → acción `crear_carpeta` del Apps Script; si ya existe una con ese nombre, usa esa) y debajo «O elige una que ya existe».
  El albarán sin proveedor no ofrece crear: primero «Cambiar». El script desplegado en casafonsomc **se actualizó el 19/11/2026 (versión 5**; acciones `puede` y `crear_carpeta` de
  `tools/correo-casafonso.gs`, misma implementación y misma `CLAVE`; proyecto «Proyecto sin título» de script.google.com). Si el
  script no las tuviera, `drive_puede_crear()` da falso, no sale «Crear» y la pantalla explica que se cree en Drive y se pulse
  «Actualizar la lista». Publicado el 19/11: al arrancar pasaron solos a sus carpetas nuevas los 3 de Bernardo y el de Juan Roces
  (visto en Drive). «Crear esta carpeta» solo probado con Drive de mentira: falta verlo con uno de verdad.
- **Borrar varios desde la lista (19/11/2026, Andrés: «si los subo, están mal y los quiero volver a subir»)**: en `AlbaranesNueva` el
  botón «Solo archivar» pasa a ser **«Seleccionar»** (en las dos pestañas). Se marcan los que sean (también los que se están leyendo o
  en cola: la lectura ya aguanta que el albarán desaparezca) y abajo: «Borrar N» y, en «Por colocar», «Archivar N» (solo cuenta los
  leídos sin terminar). «Marcar todos» va en el renglón de ayuda. Borrar pide confirmación (`HojaBorrar`: lista de los marcados, «No
  se puede deshacer», casilla **«Quitar también sus copias de Drive»** marcada por defecto: van a la papelera de Drive; si no, al
  volver a subirlos quedarían dos veces). Usa `DELETE /api/documents/{id}?drive=true` uno a uno. Si se borra mientras su copia se
  estaba guardando, `drive_proveedor.guardar` quita el archivo recién subido para que no quede suelto.
- **Cambiar o quitar un código de barras ya puesto (24/11/2026, Andrés: «si lo metemos mal, ahora no se puede cambiar»)**: en
  `RecibirPage` el código puesto era solo texto. Ahora se toca (lápiz, `rc-codigo-btn`) y sale una hoja (`rc-hoja-codigo`): «Está
  mal: poner otro» abre el lector para ese artículo en modo cambio (`escCambiar`: cámara, lector de mano o tecleado; cambia, cierra
  y no pasa al siguiente; «Deshacer» devuelve el de antes; si se lee el mismo, lo dice) y «Quitarlo (dejarlo sin código)», también
  con Deshacer. En el móvil los artículos «igual» van plegados: hay que abrir el artículo para ver su código. En la PDA ya se
  podía (leer otro encima lo cambia, o «Quitarle el código»); ahora lo dice debajo del código.
- Pendiente de esta tanda: rehacer **«Consultar precio»** (Andrés: «más dinámica, para el día a día»), mirando lo mismo (código de
  barras, última compra, etiqueta de balda); probar la lectura con albaranes reales y la cámara en un móvil. Ya para todos (19/11): falta
  quitar el aviso de subidas viejo y borrar las pantallas de antes (`HomePageDeSiempre`, `DocumentPage`) cuando lleve un tiempo.

## PDA del almacén (19/11/2026, sin estrenar: falta probarla en el aparato)
Andrés tiene un lector de mano (PDA con Android viejo, teclado de números y gatillo láser; la marca y la versión de Android no se
saben: la pantalla de entrada lo dice abajo, «Android X · Chrome Y · ancho×alto»). Pidió una versión solo para ella, con su propio
código, para consultar precios y lo de compras.
- **Una página aparte, sin React**: `frontend/public/pda/index.html` (27 KB con todo dentro; sin fuentes, fotos ni animaciones).
  Dirección `/pda/` (`/pda` lleva allí: guion en `frontend/index.html`). **JavaScript del de antes a propósito** (`var`,
  `function`, `XMLHttpRequest`; comprobado con `npx acorn --ecma5`): no pasarlo a moderno. El service worker no la toca
  (`sw.js`: las navegaciones a `/pda` no se guardan como si fueran la app).
- **El lector escribe como un teclado** en el cuadro de arriba, que siempre tiene el foco y va con `inputmode="none"` para que no
  salga el teclado de la pantalla (botón «abc» para escribir un nombre o un código a mano). Vale con Intro al final o sin él (si
  llega todo de golpe, se da por leído a los 0,3 s). Atrás del aparato funciona (`#precio`, `#albaranes`, `#a/<id>`).
- **Precio**: lee un código → nombre, precio con IVA muy grande, sin IVA, código, última compra (fecha, proveedor, nº de compras) o
  «Tarifa de …»; el coste, tapado tras «Ver el coste». Si hay varios, lista para tocar. Por nombre o código con «abc».
- **Albaranes**: los que están por colocar con «faltan N»; se abre uno y va artículo por artículo sin código: se lee y pasa solo al
  siguiente. Código que no es EAN → aviso rojo; código que ya tiene otra línea → «Es el mismo producto: ponérselo» / «No, me
  equivoqué»; «Anterior», «Saltar», «Ver todos los artículos», «Quitarle el código».
- **Servidor**: `api/pda.py` + `services/pda_service.py` → `GET /api/pda/precio?q=` (EAN, con y sin el cero de delante → código
  exacto → palabras del nombre; mira los albaranes leídos y **todas las tarifas** con su copia guardada, sin ir a Drive; índice en
  memoria que se rehace cuando una tarifa se vuelve a leer), `GET /api/pda/albaranes`, `GET /api/pda/albaranes/{id}`,
  `PUT /api/pda/articulos/{id}/ean {ean, forzar}`. Respuestas pequeñas (sin campos vacíos).
- **Su propio código**: persona `pda` (rol `pda`, «PDA del almacén») en `access_service.PERSONAS`; se lo pone Andrés desde
  «Códigos». Con ese código el servidor solo deja `/api/pda/*` (`main.py`) y la app normal manda a `/pda/`. La página también
  entra con el código del encargado o de la tienda; con el de reparto o el de Manolo, no.
- Probado en local a 320×533 escribiendo como un lector (`backend/tests/test_pda.py`, 8 pruebas). **Sin probar en la PDA de verdad**:
  si el Android es anterior al 7.1 puede que ni abra la página (certificado de la web); si el lector no escribe en el cuadro, mirar
  en los ajustes del lector el modo «teclado» / «salida al foco».

## Lanzamiento de la versión 2027 para todos (preparado el 30/12/2026; **cambia sola el 2 de enero de 2027**)
Andrés: «prepara el lanzamiento para todos los usuarios, cada uno con sus características, para el dos de enero. Añade una breve introducción de los cambios».
- **Cuándo y quién**: `lib/version27.ts` (`puesta()`), con el día que da el servidor en `/api/acceso/estado` y `/entrar` (`v27: {desde, modo}`; `DESDE` en
  `api/version27.py`), guardado en el aparato (`cfV27`) para que valga sin cobertura. La misma cuenta está en el guion de `index.html`: cambiar los dos.
  Con la app abierta de la víspera, `NuevaVersion` lo mira cada 5 min: recarga sola en Inicio sin nada a medias o saca la barra.
- **Vuelta atrás sin publicar**: Andrés, Más → «Quién tiene la 2027» (`Lanza` en `mas.js`; tabla `version27_personas`, `GET/PUT /api/v27/lanzamiento`): a cada
  uno se la adelanta («ya»), se la quita («no») o la deja para su día, y ve la presentación que le sale. Además, por aparato: Más → «Volver a la versión de siempre» (Andrés y la tienda).
- **Qué ve cada uno** (`SUYO` y `menu` en `App27.js`; `rol()`, `enTienda()`, `esMelchor()`, `esManolo()` en `nucleo.js`; qué datos pide, `LO_SUYO` en `estado.js`). Lo que no es suyo lleva a su
  primera pantalla, y el servidor tampoco se lo da (`_solo(...)` en `api/version27.py`, listas de `main.py`; pruebas en `test_version27.py`):
  - **Patricia, Oscar y la tienda**: todo menos Vencimientos, Códigos, Márgenes y «Quién tiene la 2027». Los turnos, solo verlos. El código compartido no es de nadie («La tienda»).
  - **Melchor** (`reparto.js`): Hoy (su turno en grande, sus cargas con un solo botón, recados, horario de esta semana y la que viene, firmar otro albarán), Turnos y Más. En la carga solo marca,
    confirma, firma, «No está», llama y «Cómo llegar». La copia, por WhatsApp o correo, o «se la da la tienda» (queda «Sin copia»). Sin importes.
  - **Manolo**: Precios (sin piensos; con coste) y Vencimientos, solo mirar. No le sale lo de «Para revisar».
  - El álbum y los sobres, solo Andrés y la tienda; las animaciones, todos.
- **La presentación la cuenta Javi** (`hola.js`, `cada-uno.css`; Andrés, 31/12/2026, 21:06): una vez por persona y aparato (`cf27hola`), después de la animación de abrir. Él en un bocadillo, con las letras saliendo (por escrito,
  no en alto), y delante la tarjeta. Cinco láminas la tienda (hola, dónde está cada cosa, lo nuevo, su botón y qué pedirle), tres Melchor, dos Manolo y dos la tableta. Melchor, Manolo y la tableta no tienen a Javi: ahí solo
  presenta, sin prometer que se le pueda preguntar. A Andrés no le sale sola; ve la de cada uno en «Quién tiene la 2027». Si cambia el nombre de un apartado, cambiarlo ahí.
- **Recados para otros**: en Apuntar, «Para quién» (uno mismo, otro o la tienda); les suena el móvil si tienen los avisos. Cada uno ve los suyos; en los aparatos compartidos salen también los de Patricia y Oscar.
- **Sin cobertura (Melchor)**: `datos.js` pone encima de lo del servidor lo marcado en la cola (antes, al marcar sin red, la marca se borraba a los segundos) y el service worker guarda los recados, el logotipo y la letra.
- Si alguien entra con otro código sin cerrar la página, se recarga (`AccessGate`): los datos y las pantallas son de cada uno.
- La versión de siempre sigue entera en el código. Borrarla cuando lleve un tiempo sin usarse.
- Probado en local con datos inventados y Chrome: cada persona en 320, 390, 860, 1366 px y tableta, de noche, sin cobertura de principio a fin, el cambio a medianoche y la vuelta atrás.
  **Sin probar en los aparatos de verdad**: la Topaz y la impresora con esta versión, la tableta de la tienda y los móviles de Patricia, Oscar, Melchor y Manolo.

## Versión 2027 entera (25/12/2026; hasta el 01/01/2027 «En pruebas», solo con el código de Andrés)
Andrés la aprobó en una prueba aparte y pidió: «actívame esta nueva versión, pero a mí solo de momento», con modo tableta y «el diseño
nuevo en todos los apartados». Es otra interfaz completa sobre **los mismos datos**: lo que él hace en ella lo ve el resto en la suya.
- **Marca**: `frontend/src/lib/version27.ts` (ver «Lanzamiento»; `cfVersion27 = siempre` en el aparato → la de siempre).
  Volver: Más → «Volver a la versión de siempre». Ponerla: en la de siempre, el círculo → «Ir a la versión 2027». Si la nueva fallase,
  la pantalla de error lleva «Abrir la versión de siempre». `AppShell` (`App.tsx`) la carga aparte (`lazy`): el resto no la descarga al abrir.
- **Código**: `frontend/src/v27/`, en JavaScript con plantillas `htm` (`h.js` las pasa a React). `App27.js` marco y menú · `estado.js` datos
  (`S`, `trae(...)`, `haz({ya, msg, api, des, toca})` = cambia en pantalla, guarda y ofrece «Deshacer») · `datos.js` pasa lo del servidor a
  las pantallas · una por apartado: `hoy`, `precios`, `encargos` (pedidos + reparaciones + patatas + Apuntar), `albaranes` (venta, firma, copias,
  clientes, cierre del mes), `cargas` (+ compras), `turnos`, `venc`, `mas`, `tableta`, `album` / `pegatinas` (motor y dibujos propios en `v27/tejado/`).
  Pantallas en la dirección `/#precio-…`; las direcciones de siempre (avisos, enlaces) llevan a la suya (`nueva()` en `App27.js`).
- **Dos pantallas siguen siendo las de siempre, vestidas** con `v27/antes.css` (`.cf-antes`): recibir mercancía (`RecibirPage`) y márgenes
  (`AjustesPage`), más `SubirVarios` y `EscanerCodigo`. Un cambio en ellas vale para las dos versiones. Los estilos nuevos van todos bajo `.a27`;
  no usar allí nombres sueltos que ya use lo de siempre (`sube`, `hecho`…: chocaban).
- **Diseño «Limpio»**: fondo blanco, letra Figtree, un solo verde (`#17794A`) para lo que se toca, filas como las de WhatsApp. El verde oscuro le
  cansaba y no quiere elegir él los colores. Turnos: un color por jornada, igual para todos. «¿Llega el dinero?», descartado. Las pegatinas,
  las sorpresas y las fiestas se quedan, también al firmar, entregar o mandar la copia.
- **Encargos con pestañas arriba (25/12/2026, Andrés: las patatas estaban escondidas en un submenú)**: Todo | Pedidos | Reparaciones | Patatas
  (`TabsEnc` en `encargos.js`), como las de Albaranes. En «Todo», si hay patatas por llevar, también una fila que lleva a ellas. Los botones de
  debajo (Avisar, Pedir…) cuentan solo lo de la pestaña; desde Hoy (`encargos-llegado-todo`) se abre siempre en «Todo».
- **Faltas (26/12/2026, Andrés: «las cosas que faltan en la tienda, ¿en qué sección están?»)**: pestaña propia en Encargos (Todo | Pedidos | Reparaciones |
  Patatas | Faltas; `Faltas` en `encargos.js`, `/#faltas`), por proveedor, con «Copiar», «Ya está pedido», quitar y tocar una para cambiarla o decir a
  quién se pide (`PUT /api/v27/notas/{id}` con `texto` / `proveedor`). Antes solo salían mezcladas en «Por pedir»; ahí siguen, en «Todo». Fila propia en Hoy;
  las filas de Hoy de pedir y de taller abren su pestaña con el mismo número (`encargos-pedir-pedido`). En el móvil las pestañas van sin número: no caben.
- **Modo oscuro (26/12/2026)**: se pone solo con el del móvil, la tableta o el ordenador (`prefers-color-scheme`), sin botón. Los colores son variables: los claros
  en `.a27` de `v27.css`, los oscuros en `noche.css` (gris grafito, no verde). **No poner colores fijos en las pantallas nuevas**: `--s`/`--s2`/`--s3` fondo y tarjetas, `--e`
  lo que va encima, `--t`/`--g` letra, `--v` verde para letra e iconos y `--vf` para rellenar (letra blanca encima), `--r`/`--rf` el rojo. En `.cf-antes` el rojo es
  `--rojo` (allí `--r` es el redondeo). Papel y fotos (etiqueta, albarán, hueco de la firma, fotos de producto) siguen claros. `index.html` pone el fondo antes de
  cargar (`v27-carga`) y `App27.js` el color de la barra del móvil. La versión de siempre no tiene modo oscuro y no cambia.
- **Cristal, «1 · Un toque» (29/12/2026, Andrés eligió entre dos muestras)**: `cristal.css`. De cristal **solo lo que flota**: barra de abajo (ahora
  una pastilla despegada), flecha y botones de la cabecera, cuenta, avisos, ventanas, menú del ordenador, mandos de la tableta y las barras de elegir y de recibir. Listas, precios y
  botones de dentro, macizos. Colores en `--cr` / `--crn` / `--cr2` / `--tin`, brillo del canto en `--borde`; `--pie` y `--suelo` dicen dónde va lo que flota abajo (lo nuevo que se ponga encima de la
  barra, con `bottom: var(--suelo)`). El `backdrop-filter` se escribe entero: el Safari de antes no lo entiende con `var()`. Con «Reducir transparencia» o sin desenfoque, macizo.
  En la tableta la cabecera va encima de la lista: su alto está en `--tbh`. Descartado: «Todo de cristal» (fondo de color y listas de cristal).
- **Fondo con color y tarjetas, «punto intermedio» (29/12/2026, Andrés: con el cristal solo «no noto grandes cambios» en el móvil y el ordenador)**: `fondo.css`, ahora el último
  que se carga. Fondo verde muy claro con una luz azulada (`--luz`, fija detrás de todo; de noche, casi negro) y las listas en tarjetas macizas (`--tj`). Una regla para todo:
  **sobre el fondo** lo que se toca es blanco con sombra (`--s2` = `--tj`); **dentro de una tarjeta** es gris y sin sombra (`--s2` = `--gr`, `--som: none`). Una lista nueva entra sola si es una
  `.pila` de `.fila`, `.enc`, `.art`…; si es otra cosa, añadir su clase a la lista de tarjetas de `fondo.css` (está dos veces: `.main` y `.tb-i`). La cabecera pegada lleva la misma luz (`--luza`) para
  que no se vea una banda. `.cf-antes` (recibir, márgenes) tiene su apartado. **Tableta**: el desenfoque solo en el buscador y la cesta; con más, la lista de una familia iba a 40 imágenes por
  segundo con el procesador frenado cuatro veces (ahora 60, como antes). El color del fondo sale también en `index.html` (`v27-carga`) y el de la barra del móvil en `App27.js`.
- **Borde de arriba en el iPhone (29/12/2026, Andrés: «el degradado le come unos milímetros al logo y a mi círculo»)**: desde iOS 26 el iPhone difumina el borde de arriba de las apps instaladas
  (unos 40 px dentro de la página; no hay ajuste para quitarlo). Lo quita si a 4 px del borde, en el centro, hay algo `fixed` a todo el ancho, de más de 10 px de alto y con `background-color` liso: es
  `.techo` (`App27.js`, estilos al final de `fondo.css`, solo por debajo de 1000 px). De ese color (`--alto`) pinta también la barra de la hora, así que el fondo empieza liso en `--alto` y la luz sale más
  abajo. No poner nada `fixed` y estrecho arriba en el centro, ni cambiar `apple-mobile-web-app-status-bar-style` (con `black-translucent` vuelve). La cabecera del móvil baja 10 px (8 px las de
  dentro); `.meds` se pega a 67 px. Reglas: github.com/rexdotsh/ios-pwa-top-blur.
- **La barra de abajo se encoge al bajar (31/12/2026, Andrés: «que se minimice como en Instagram»)**: al bajar una lista queda más baja y estrecha (48 px, solo iconos y números) y al subir, al llegar arriba o al cambiar de
  pantalla vuelve a 64 px con sus nombres. `desliza` y `encoge` en `App27.js` ponen la clase `desl` en `<html>` (sin repintar la app); el resto es CSS, en `cristal.css`. Lo que va encima (cuenta, avisos, barra de elegir y la de
  recibir) baja 16 px con ella, con `translate`: no cambiar `--suelo` al deslizar, que obliga a recalcular la lista entera. Botones de 45 px como mínimo a 320 px. El botón de Javi lleva su propia cuenta y se esconde por detrás de la barra a cámara lenta y con desenfoque de movimiento (Andrés, 31/12/2026, 18:58): `.as-b.baja` en `asis.css`; el desenfoque es solo vertical porque el botón se aplasta (`scale` del `button`), se desenfoca así y se estira lo mismo. Si se toca uno de los dos números (3 y ,3333), cambiar el otro.
- **La burbuja de la barra (31/12/2026, Andrés: «mantienes pulsado, arrastras y se arrastra contigo esa burbuja de cristal, hasta que la sueltas encima de una»)**: `barra.js` + `barra.css`. Lo del apartado en el que se
  está ya no es un fondo de cada botón: es una burbuja suelta que va de uno a otro. Con un toque va sola; manteniendo el dedo 0,12 s o deslizándolo se levanta, se pega al dedo y se entra donde se suelta (volver a
  donde se estaba = nada). Si la barra estaba encogida, se abre. Lo de dentro se ve en verde y más grande, como una lupa: son dos copias de los botones (`.nav-d>.nav-f`, la de verdad, con un hueco; `.nav-v`, la verde, recortada
  por la burbuja). La posición son cuatro variables con muelles (`--i`, `--z`, `--g`, `--a`) y el bucle se para solo. Vale para los tres botones de Melchor y de Manolo. Los estilos de un botón, en `.nav a` (valen para
  las dos copias); los del elegido, en `.nav-v a`. Mirado también con el motor de Safari (`playwright install webkit`).
- **Álbum de pegatinas coleccionables (27/12/2026, Andrés: «mejor que no pusiese lo que son, sino que se fuesen desbloqueando»)**: 43 en cinco familias
  (`coleccion.js`; 45 cuando haya `CUMPLES` y `ANIVERSARIO`). Lo que no ha salido es un hueco con su número: ni nombre ni silueta. Al salir una cae un sobre
  (`AvisoSobre`; nunca con el cliente delante: ni en «firma» ni en «Firmado») y se abre en el álbum. Cuándo sale cada una, en `album.js`: `una('clave')` la primera vez,
  `pega('clave')` cada vez (cuenta). Las raras salen al azar y llevan brillo de colores. Cada persona tiene su álbum en el servidor (`album_pegatinas`,
  `/api/v27/album`), así es el mismo en todos los aparatos. **Dibujos**: en `v27/tejado/album.js` (ver «El tejado, a pincel»); la misma función pinta la pegatina quieta y la que se dibuja sola →
  `python3 tools/pegatinas-album.py [nombre…]` → `public/v27/album/*.webp` (al cambiar uno, subir el `?v=` de `foto` en `coleccion.js`). **Todas se pueden volver a ver**
  desde el álbum («Ver la animación», `anima` en `album.js`): arranques y fiestas enteros, momentos con su escena y el resto con `momento('peg:'+clave)`. `album.js` no puede importar `hoy.js` (vuelta circular:
  la app no arranca). No contarle a Andrés cuáles son: quiere que sean sorpresa.
- **El tejado, a pincel (30/12/2026, Andrés: «ahora ya me cuadra más»)**: pegatinas, sorpresas, fiestas, momentos, avisos y pantallas vacías de la 2027, en un solo estilo. **La regla**:
  una línea de pincel del color de la letra (oscura de día, clara de noche) y **una** mancha de color corrida detrás, el verde de la casa salvo lo que tenga color propio. El tejado del logo es el
  personaje, **dibujado igual que lo demás**: descartado ponerlo liso (parecía «un pegote»), los saltos del camión, las manos y lo de antes (vector a dos tonos). Nada vuela en bloque: se dibuja,
  se pinta, se dobla o se borra. Código en `v27/tejado/`, sin librerías: `trazo.js` (línea y mancha), `piezas.js` (tejado, camión, casa…), `escenas.js` (firmar, entregar, copia, guardar, avisos,
  gorros de temporada al firmar), `arranque.js` (6 sorpresas + 10 fiestas; el logo acaba en la cabecera), `album.js` (45 dibujos), `dibuja.js` (se dibujan solas). `pegatinas.js` las lleva a las
  pantallas. Orden de las sorpresas en `cfSorpresas27` (primero las no vistas, luego 1 de cada 10). Pruebas: `/?sorpresa=…`, `/?fiesta=…`. Al firmar se ve la firma de verdad: con el dedo, los
  trazos (`recien.trazos`); con la Topaz, la imagen pasada a la tinta del dibujo. Con «Reducir movimiento», nada de esto se mueve. La versión de siempre conserva las suyas (`components/*`).
- **El sobre de las pegatinas, a pincel (31/12/2026, Andrés: «sigue siendo del estilo anterior»)**: `tejado/sobre.js`. Sobre de papel con la solapa verde, cerrado con una pegatina redonda del tejado; al
  abrirlo, la solapa se dobla hacia arriba y la goma del revés es el tejado del logo; la pegatina sube de dentro y sigue sola en la página justo desde donde la dejó el sobre (`peg(FUERA)` → `--de`, en
  `Ver` de `album.js`), y el sobre se borra. `Sobre` (pequeño: aviso, tarjeta y huecos del álbum; `hace` = se dibuja solo), `SobreGrande` y `Celebra` (rayos y papelillos a pincel; en las raras los rayos se
  quedan, dorados) están en `pegatinas.js`. La pantalla de abrir ya no es negra: lleva `--luz`, como los demás momentos. Con «Reducir movimiento» sale la pegatina directamente.
- **Salvapantallas (30/12/2026, Andrés: «algo salvapantallas para el modo tableta o el ordenador… que nos cuidamos los detalles»)**: al minuto sin tocar nada, en tabletas y ordenadores (en el móvil no
  sale solo; se ve desde Más → Salvapantallas). `salva.js` decide cuándo; `tejado/ruta.js` es lo que se ve: el camión sale de la tienda con el tejado, cruza el occidente, se lo pone a una casa y vuelve a por
  otro, con la hora en letra muy fina (la pidió así al ver la de pincel: Urbanist Thin, `fuentes/reloj.woff2`, solo las cifras; se escriben solas). El sol, la luna (con su fase), el atardecer y la noche son los de la hora y el día en Boal (`sol()`); árboles según la época, orbayu a ratos, gorro y nieve en las fiestas. A la hora
  de comer y con la tienda cerrada (`tienda()`: horario de Boal y festivos de Turnos) el camión duerme. No enseña datos: lo ven los clientes.
  La pantalla sigue debajo tal cual, y al tocar se vuelve a ella; ese toque no aprieta nada. Una letra o el lector de códigos despierta y además se escribe. **No sale** firmando ni en «Firmado», con la cámara,
  ni en el ordenador si se está en otro programa (TreyFACT delante). Con él puesto, `useReposo` espera: el albarán abierto no se cierra. Cerrada la tienda, a los cinco minutos suelta la pantalla de la tableta
  (`descansa`, `cf-duerme` / `cf-despierta`) y se apaga según tenga puesto el aparato. Si el aparato va justo, baja detalle y fotogramas solo. Se quita por aparato (`cf27salva`). Prueba: `/?salva=3`.
  Una parada nueva del camino: añadirla a `ESTACION` y a `CAMPO`. Los montes y las piezas se pegan con `pega` (sin escalar): escalados iba a la mitad de velocidad.
- **Al firmar** no queda el albarán: sale «Firmado» con Imprimir, WhatsApp, Correo o «No quiere copia» y vuelve sola a la lista.
- **Modo tableta** (`tableta.js`): se abre solo en las tabletas (`esTableta()`; «Abrir siempre en modo tableta» en Más, clave `cf27tab`).
  Tocar un artículo de cuadrícula lo suma a la cuenta; la cantidad se puede escribir (`cuantos`, también en el móvil) y ahí salen el palé o el
  rollo entero (línea `id#n` de la cuenta). Tumbada, el precio a la derecha; de pie, sube desde abajo.
- **Calculadora (28/12/2026, Andrés)**: `calc.js` (`calculadora({suma, linea, t})`; las cuentas en `tecla` / `res`: primero × y ÷, y «10 + 40 %» son 14). Botón arriba en el modo
  tableta y «Añadir algo a mano» en la cuenta (también en el móvil y el ordenador; la cuenta se abre aunque esté vacía). Lo puesto a mano es una línea más de `S.cuenta`
  (`id: 'mano~…'`, `q` nombre, `v` precio con IVA, `d` la operación, que no se guarda si lleva % para no enseñar el margen) y `deId` la da como un artículo; tocarla la
  cambia. Va siempre al 21 %. Al cerrar la calculadora, lo que había se guarda cinco minutos.
- **Servidor**: `api/version27.py` (`/api/v27`; quién puede cada cosa, con `_solo`): faltas de la tienda y recados (`notas_tienda`), papelera de 30 días (`papelera`),
  teléfonos y correos, facturas de 14 meses y corregir un vencimiento mal leído (`venc_notas`; `importar` lo respeta). **Borrar un pedido, una
  reparación o un encargo de patatas guarda copia en la papelera lo borre quien lo borre** (recuperar, Andrés y la tienda).
- Quitado en la nueva (dicho a Andrés, pantalla «Qué cambia»): Consultar precio, Catálogo, Etiquetas 100×50, Análisis, tutorial y el correo en Inicio.
- Para pasarla a todos: hecho el 30/12/2026 (ver «Lanzamiento»).
- Probado en local a 320, 390, 860, 1366, 1920 px y tableta tumbada y de pie: firmar (también sin cobertura), copia, facturar, pedidos, reparaciones,
  patatas, cargas, entregado sin firma, compras, precios, etiquetas, turnos (1.736 días comparados con el cuadrante del servidor) y
  vencimientos; con los códigos de Patricia, la tienda, Melchor y Manolo sigue la de siempre. **Sin probar**: la tableta de firma Topaz, la impresora, el
  iPhone y la tableta de la tienda.

## Asistente y «Mis apuntes» (31/12/2026)
Andrés: «ahora uso el WhatsApp para anotar las cosas, tengo un grupo conmigo mismo… quiero decírselas al asistente, que las guarde, y que cuando le pregunte qué tenía que traer me lo diga y me lo
enseñe». Y: «es algo mío personal, solo verlo yo», distinto de las faltas y los recados de la tienda. Plan y decisiones en `claude/asistente-plan.md` (proyecto); diseño, forma A «De cristal».
- **Se llama Javi (31/12/2026)**. El icono de antes (el tejado con las rayas de la voz) Andrés lo veía «muy frío» y quería «algo de personalidad». Es un personaje: profesor de historia que a veces echa una mano en la tienda. Su cara está en
  `asis/javi.js`, dibujada con el pincel de `v27/tejado`; no hay ninguna imagen. `<Javi lee={() => ({est, niv, hasta, duerme})}>`: `est` calma · oye · piensa · habla · duerme, `niv` el volumen (mueve la boca), `hasta` sonríe hasta esa hora. Quieto en el botón
  solo se repinta al parpadear, así no gasta batería. En el botón, el círculo le corta el busto y la cabeza asoma (`clip`). Descartados: la casa con cara y el petirrojo en el tejado, y él mismo con boina.
- **Sus lecciones (31/12/2026)**. Andrés: «si nadie le pregunta nada, que salga un cuadro de diálogo pequeño en la esquina de su cara contándole algo de historia… como cada X tiempo, como un easter egg». En Hoy, tras 20 s sin tocar
  nada, un bocadillo (`Bocadillo` en `asis.js`, `.as-bo`): las letras van saliendo y él mueve la boca; se quita solo. **Una sola por cada vez que se abre la app** (Andrés, 15:40; volver a ella tras 10 min tapada también cuenta; pidió 30 s, son 20 porque muchos móviles apagan la pantalla a los 30), sin repetir hasta decirlas todas (`cf27javi`). Al tocarlo se abre la
  conversación con «Cuéntame más». No sale con otra cosa encima, escribiendo ni con el salvapantallas. Se quita por aparato en Más → Javi. Prueba: `/?javi=3`. Las frases, 100, en `asis/sabias.js`: de Boal, Villayón y la zona, de lo que hay
  en la tienda, de clase y 21 con su día. **Solo datos seguros** (cuáles se miraron y dónde, y cuáles no, en `claude/javi-lecciones.md` del proyecto); hasta 170 letras y la gracia al final.
- **Para quién (31/12/2026, 21:06)**: Andrés, Patricia, Oscar y el código de la tienda (`conAsistente`). Melchor, Manolo y el modo tableta, no. Hay **dos Javis**: el de Andrés, con sus apuntes, y el de la tienda, que en vez de
  apuntes tiene **lo que falta** y los **recados** (`INSTRUCCIONES_TIENDA` y `HERRAMIENTAS_TIENDA`; lo común sale de las de Andrés con `_trozo`). `_quien` dice cuál toca. En la app, `esAdmin()` en `asis.js` y `manos.js` (`dejar`).
  La tienda no ve ni apuntes, ni vencimientos, ni el gasto, y el coste no se dice en alto (`sinCoste`): puede haber un cliente delante. Andrés se lo quita a uno en «Quién tiene la 2027» (`app_settings.asistente_sin`).
- **Lo que dicen los demás le llega a Andrés**: las faltas se guardan al momento (con Deshacer; las repetidas no) y le suena el móvil **un solo aviso** con todo lo del día (`_falta_a_andres`; `callado`: cambia sin volver a
  sonar). Al abrir Hoy, Javi se lo dice en el bocadillo antes que cualquier lección (`loNuevo`, `cf27dicho`, una vez por aparato); al tocarlo salen, con quién lo dijo. También en Faltas y si pregunta «¿qué me han dicho?».
- **A las pacas de paja (31/12/2026, 21:14; Andrés: «si no le haces mucho caso… que diga que se va a dormir a las pacas de paja»)**: a los 45 s sin tocar nada (`SUEÑO` en `javi.js`), en Hoy lo dice una vez por apertura y se
  duerme encima (`pacas`); en la ventana de escribir, igual; hablando, a los 27 s la app le manda «(silencio)», él lo dice en alto, cuelga y se queda dormido hasta que se le toca. Las frases, en `sabias.js`.
- **Los apuntes son de una persona y de nadie más**: tabla `apuntes` (no `notas_tienda`), `GET/POST/PUT /api/v27/apuntes`, filtrados por `persona` y, además, solo admin (`ANDRES` en cada una de sus rutas de `api/asistente.py`). No
  salen con otro código, ni los pide la app (`LO_SUYO` en `estado.js`). Listas: `traer` (de Valdedo a Boal), `llevar` (de Boal a Valdedo), `hacer`; con quién lo pide, día y hora. Van en la copia
  diaria de la base de datos al Drive de casafonsomc, como todo lo demás. Lo que Andrés se apunta a sí mismo en «Apuntar» también va aquí.
- **En la app** (`frontend/src/v27/asis/`): `apuntes.js` (cuaderno, `#apuntes`, y `EnHoy`: cinco como mucho, encima de Pendiente), `asis.js` (botón, conversación, tarjetas, gestos), `manos.js` (lo que puede hacer),
  `voz.js` (grabar y hablar), `charla.js` (la conversación), `dicho.js` (cómo se dice), `asis.css` (el último CSS que se carga). `conAsistente()` dice para quién es.
- **La IA solo entiende y elige; la app hace.** Las herramientas (`HERRAMIENTAS` en `services/asistente_service.py`) se ejecutan en el aparato, con la sesión de quien habla. **Los precios, los totales y las
  compras los escribe `manos.js`**, no la IA. Los apuntes se guardan al momento, con «Deshacer»; pedidos, reparaciones, faltas y recados salen en una tarjeta y no se guardan hasta tocar Guardar
  (`comoGuardar` en `encargos.js`, lo mismo que usa Apuntar). No puede borrar, firmar, cambiar precios ni mandar nada. Una herramienta nueva: en `HERRAMIENTAS`, en `MANOS` y nombrada en `INSTRUCCIONES`.
- **Una pregunta = una o varias vueltas** a `POST /api/v27/asistente`. En los modelos 5.x los bloques `thinking` se devuelven tal cual y solo valen si lo de delante no cambia: por eso la hora, la pantalla y los apuntes van en el
  mensaje (`situacion`, que el aparato devuelve igual en cada vuelta) y no en las instrucciones, y de las preguntas de antes solo va el texto. Se llama por `httpx`, no con el SDK (0.40 es antiguo).
- Modelo `CLAUDE_MODEL_ASISTENTE` (Haiku 5.5; si no puede, el de leer albaranes) y tope `ASISTENTE_TOPE` (10 $ al mes). Lo gastado y lo que buscó y no está: Más → Asistente. No se guarda lo que se pregunta.
- **Sin cobertura o con la IA caída no se pierde nada**: lo que no es una pregunta se apunta tal cual (`aOjo`), espera en `cf27apuntes` y se manda solo; «¿qué tengo que traer?» se contesta con lo que hay en el aparato.
- **Conversación hablada (31/12/2026): un agente de voz en su cuenta de ElevenLabs** (plan Creator; lo creó y lo gestiona Claude con el conector de ElevenLabs: «Casa Fonso · Asistente de Andrés»). Andrés: el
  dictado del iPhone «la mitad de las palabras no las entiende», su voz «es muy robótica»; «quiero tener una conversación como la que tengo contigo en la aplicación de Claude». El micro de la ventana, o mantener pulsado
  el botón, la abre (`asis/agente.js`; la herramienta `@elevenlabs/client`, en `asis/linea.js`, trozo aparte que solo baja quien habla). Oye, contesta en poco más de un segundo y se le puede cortar hablando o tocando el
  tejado. «Nada más, gracias» la termina; 45 s sin hablar o con la app tapada, se pausa. Va por WebRTC y, si la red no lo deja pasar en 7 s, por WebSocket.
  - **Lo que hace en la app sigue haciéndose aquí** (`manoVoz` en `asis.js`, con las mismas `MANOS`): los precios y las cuentas se los da la app («Dile solo: …»). Las 11 herramientas del agente («client», con respuesta) se llaman igual que
    `HERRAMIENTAS`; si se cambia una, hay que cambiarla también en ElevenLabs.
  - **La tienda tiene su versión: la rama «Tienda» del mismo agente** (`RAMA_TIENDA`), con su texto y sus herramientas. Se entra poniendo `branch_id` **en la dirección** (`quien` en `agente.js`): el `branchId` de la librería no vale sin clave,
    contestaba la de Andrés. Lo que se cambie en la principal no pasa solo a la rama. Tope: 4 conversaciones a la vez y 150 al día, entre todos, en el plan de Andrés.
  - **Sus instrucciones están en `tools/asistente-voz.md`** (Andrés) y `tools/asistente-voz-tienda.md`, que son copias: las que valen son las del agente. Al cambiarlas, cambiar las dos y volver a pasar sus pruebas de ElevenLabs («Día normal…», «Cosas raras…», «Breve…», «Mirar…» y «Silencio…»; en la rama, las dos «Tienda: …» y «Silencio…»), leyendo lo que dice, no solo si pasan.
    Modelo Haiku 5.5 sin pensar, voz **«Javi bueno»**, clonada por Andrés en su cuenta y la definitiva (31/12/2026, 16:06; las dos «Javi» eran pruebas y «Andres» es la de los anuncios), oído con las palabras de la casa, no guarda el audio y borra lo escrito a los 7 días.
  - **Sin claves**: el agente solo deja entrar desde la dirección de la app (y `localhost:3000`), con su tope de conversaciones al día. Su número **no va en el repo** (es público y gastaría de su plan): está en
    `app_settings.voz_agente`, se pone tocando una vez `/#hablar-agent_…` con el código de Andrés, y el servidor se lo da a él y, con su versión, a la tienda. **El micro sale siempre**; si aún no está puesto, al tocarlo se pega ahí el enlace (`falta` en `asis.js`): en el iPhone un enlace abre Safari, que no
    comparte la sesión con la app instalada, y Andrés creyó que la app no se había actualizado (31/12/2026). El gasto va en su plan de ElevenLabs, no en el tope del mes.
- **Que hable lo mínimo (31/12/2026, 15:40; Andrés: «si no, se pone a hablar y no calla»)**: «Anotado», «Hecho», «Guardado», solo el total o solo la duda; lo demás se ve en la tarjeta. Vale para lo hablado y lo escrito
  (`INSTRUCCIONES`). Como la IA tiende a repetir, cada respuesta de `manoVoz` acaba diciéndole qué decir, y en lo escrito `corto()` (`manos.js`) solo deja pasar frases muy cortas o una duda. En una cuenta, nunca dos opciones de lo mismo.
  **Cada línea de una cuenta: precio de la unidad, cantidad y total** («8 × 0,05 € la unidad · 0,40 €»; Andrés, 15:47), y lo mismo en la cuenta de Precios, para todos (`cadaUno` en `precios.js`; el mensaje al cliente no cambia). `buenDia()` corrige el año: el 31 de diciembre puso «mañana» en enero del mismo año.
- **Mantener pulsado (31/12/2026; Andrés: «le das y parece que no pasa nada», quería algo como el de WhatsApp)**: `gesto()` en `asis.js`. Al poner el dedo, el botón se hunde y se llena un aro; a los 0,3 s salta, suena un pitido (`salta()`)
  y la ventana crece desde él **ya escuchando, sin soltar**. En Android además vibra; el iPhone no deja vibrar a las webs. El botón sigue montado hasta soltar y ese toque se tira (`traga()`): si no, caía en «Terminar».
- **Se coloca las gafas al contestar (31/12/2026, 16:08; Andrés: «es un gesto muy suyo»)**: se le escurren hasta la punta de la nariz y se las sube con el dedo (`GAFAS` y `mano()` en `javi.js`). Con cada respuesta, no más de una vez cada
  nueve segundos; si además está contento, después del salto. Al saludar, no.
- **El iPhone vuelve a pedir el micrófono y la cámara cada vez que se abre la app** y desde aquí no se puede quitar: a las webs puestas en la pantalla de inicio solo les vale el permiso mientras siguen abiertas (bugs.webkit.org 327237, sin
  arreglar en iOS 26 y 27). Descartado dejar el micro abierto por dentro: saldría siempre el punto naranja. Solo lo arreglaría una app de verdad del App Store, o que Apple lo cambie. En Android y en el ordenador se pide una vez.
- **La conversación de antes, hecha aquí** (`asis/charla.js`, `services/voz_service.py`, `/asistente/voz`, `/habla`, `/voces`) solo se usa si no hay agente y está `VOZ_CLAVE` en Railway (no está). Se borra cuando Andrés
  dé por bueno el agente en su iPhone.
- Lo que se dice no es lo que se escribe: `asis/dicho.js` pasa «6,75 €» a «6 euros con 75», «½″» a «media», «40×40» a «40 por 40». Va en trozos para que empiece a sonar antes.
- Más → «Actualizar la app» (solo Andrés, `Aldia` en `mas.js`): dice si ese aparato tiene lo último y, si no, lo pone. La portada y el `sw.js` se sirven con `Cache-Control: no-cache` (`frontend/Dockerfile`).
- Leer en alto lo escrito: el altavoz de arriba (`cf27lee`); si se le habla, contesta hablando.
- Avisos: con hora, a esa hora; solo con día, a las 8, todos juntos (`recordar`, cada 30 s). Hacen falta los avisos puestos en ese aparato.
- El botón no sale al firmar, con la cámara, en el modo tableta ni con otra ventana abierta; se esconde al bajar una lista y sube si hay barra debajo.
- Probado en local con una IA y una voz de mentira que contestan con la forma de las de verdad (`tests/test_asistente.py`) y en Chrome a 320, 390, 860 y 1366 px, de día y de noche, sin cobertura y con los códigos de los demás.
  El agente de voz, probado de verdad el 31/12/2026 desde la dirección de la app con frases grabadas (oye, hace, contesta, se deja cortar y se despide) por WebSocket; **sin probar**: por WebRTC, el iPhone (micrófono y sonido), la IA de lo escrito y los avisos.

## Pendiente (octubre 2026)
- Ordenar a mano el camión de Melchor (`reparto_orden` existe, falta endpoint y botones).
- Análisis: ordenar por importe gastado (falta `SUM` en `top-products`).
- Festivos de 2028: cargarlos en `turnos_service.FESTIVOS` cuando salgan el BOE y el BOPA (otoño de 2027).
- Probar la lectura de materiales con albaranes reales de TreyFACT (en local solo con PDFs de imitación).
- Siguiente paso pensado: carpeta vigilada en el PC de la tienda que sube sola los PDF que se guardan desde TreyFACT;
  más adelante, leer (solo leer) la base de datos de TreyFACT.
- Ideas aparcadas: márgenes de impresión de etiquetas, sección Clientes.
