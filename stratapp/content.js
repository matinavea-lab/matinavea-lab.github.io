// StratApp — apuntes de terreno. Bloques: ['h', título] ['p', texto] ['ul', [ítems]] ['tb', [encabezados], [[fila], ...]] ['tip', consejo de terreno]
// Texto propio, escrito para consulta rápida en terreno.
window.STRAT = window.STRAT || {};
STRAT.CATS = [
  { id: 'terreno', name: 'Trabajo de terreno', short: 'Describir, medir, muestrear', color: '#2E6B4A' },
  { id: 'mineralogia', name: 'Mineralogía', short: 'Reconocer minerales en mano', color: '#8A6D2B' },
  { id: 'ignea', name: 'Petrología ígnea', short: 'Plutónicas, volcánicas y piroclásticas', color: '#A3412C' },
  { id: 'sedimentaria', name: 'Petrología sedimentaria', short: 'Clásticas, carbonatos y estructuras', color: '#B58A3C' },
  { id: 'metamorfica', name: 'Petrología metamórfica', short: 'Texturas, facies y protolitos', color: '#5B5F8F' },
  { id: 'estratigrafia', name: 'Estratigrafía', short: 'Principios, contactos y unidades', color: '#6E7F3A' },
  { id: 'estructural', name: 'Geología estructural', short: 'Fallas, pliegues y mediciones', color: '#3D6A7A' },
  { id: 'economica', name: 'Geología económica', short: 'Yacimientos y alteración', color: '#8C3B5E' },
  { id: 'paleontologia', name: 'Paleontología', short: 'Fósiles, preservación y trazas', color: '#5E7A55' },
];

STRAT.NOTES = [
  // ---------------- TRABAJO DE TERRENO ----------------
  { id: 'describir-afloramiento', cat: 'terreno', t: 'Describir un afloramiento', r: 'Orden de trabajo para no olvidar nada en la libreta.', b: [
    ['p', 'Describe de lo general a lo particular: primero el afloramiento completo, después la roca y al final el detalle. Anota siempre qué ves y qué interpretas por separado.'],
    ['h', 'Secuencia sugerida'],
    ['ul', [
      'Ubicación: coordenadas, datum (WGS84), altura y referencia (quebrada, camino, cerro).',
      'Tamaño y calidad: dimensiones, si está fresco o meteorizado, cubierto o continuo.',
      'Litología o litologías presentes y su proporción.',
      'Geometría: estratificación, foliación, contactos, cuerpos intrusivos, vetas.',
      'Estructuras: fallas, pliegues, diaclasas; mide rumbo/manteo y lineaciones.',
      'Relaciones: qué corta a qué, qué está sobre qué (cronología relativa).',
      'Muestras y fotos: código, qué representa cada una y con escala y norte.',
      'Interpretación preliminar y dudas para resolver después.',
    ]],
    ['tip', 'Haz un esquema a mano del afloramiento con orientación y escala; vale más que muchas fotos sin contexto.'],
  ] },
  { id: 'describir-muestra', cat: 'terreno', t: 'Describir una muestra de mano', r: 'Qué observar con la lupa 10x y en qué orden.', b: [
    ['ul', [
      'Color en superficie fresca y meteorizada (rompe la roca para ver la fresca).',
      'Textura: tamaño de grano, forma, selección, cristalinidad, relación entre granos.',
      'Composición: minerales identificables y su porcentaje estimado.',
      'Fábrica: foliación, lineación, laminación, orientación de clastos o cristales.',
      'Estructuras: vesículas, amígdalas, fósiles, venillas, porosidad.',
      'Alteración y meteorización: minerales secundarios, óxidos, pátinas.',
      'Propiedades extra: reacción con HCl, magnetismo, densidad aparente.',
      'Nombre de la roca (clasificación) y grado de certeza.',
    ]],
    ['h', 'Estimar porcentajes'],
    ['p', 'Compara con cartillas de porcentaje visual. Error típico: sobrestimar los minerales oscuros y los cristales grandes. Si dudas entre dos valores, anota el rango.'],
  ] },
  { id: 'abreviaturas', cat: 'terreno', t: 'Abreviaturas de libreta', r: 'Abreviaturas frecuentes de minerales y términos.', b: [
    ['tb', ['Abrev.', 'Significado'], [
      ['Qz', 'Cuarzo'], ['Pl', 'Plagioclasa'], ['Kfs / FK', 'Feldespato potásico'], ['Bt', 'Biotita'], ['Ms', 'Muscovita'],
      ['Hbl / Anf', 'Hornblenda / anfíbol'], ['Px / Cpx / Opx', 'Piroxeno / clino- / ortopiroxeno'], ['Ol', 'Olivino'],
      ['Chl', 'Clorita'], ['Ep', 'Epidota'], ['Cal', 'Calcita'], ['Grt', 'Granate'], ['Ser', 'Sericita'],
      ['Mag', 'Magnetita'], ['Hem', 'Hematita'], ['Lim', 'Limonita'], ['Py', 'Pirita'], ['Cpy / Ccp', 'Calcopirita'],
      ['S0', 'Estratificación'], ['S1, S2', 'Foliaciones sucesivas'], ['L', 'Lineación'], ['F1', 'Primera generación de pliegues'],
      ['RHR', 'Regla de la mano derecha'], ['N/A', 'No observado'],
    ]],
  ] },
  { id: 'brujula', cat: 'terreno', t: 'Uso de la brújula y declinación', r: 'Medir bien y corregir al norte geográfico.', b: [
    ['p', 'La brújula apunta al norte magnético. La diferencia con el norte geográfico es la declinación magnética, que cambia según el lugar y el año.'],
    ['fig', 'declinacion'],
    ['ul', [
      'La declinación cambia de una zona a otra y año a año; consulta el valor actual para tu zona antes de salir (por ejemplo, en el calculador de declinación de NOAA) y fíjate si es hacia el este (+) o el oeste (−).',
      'Puedes ajustar la declinación en la brújula o corregir en la libreta, pero anota cuál usaste.',
      'Aleja la brújula de martillos, celulares, vehículos, cercas y rocas con magnetita: desvían la aguja.',
      'Para el manteo apoya el clinómetro sobre una superficie representativa, no sobre una irregularidad.',
      'Mide varias veces en el mismo plano; si varía mucho, la superficie no es plana o hay interferencia.',
    ]],
    ['tip', 'Sobre rocas muy magnéticas (basaltos, cuerpos de magnetita) mide con un libro o tabla apoyada en el plano y la brújula alejada de la roca.'],
  ] },
  { id: 'muestreo', cat: 'terreno', t: 'Muestreo', r: 'Cómo tomar, rotular y registrar muestras.', b: [
    ['ul', [
      'Toma roca fresca, del tamaño de un puño como mínimo (más grande si es para geoquímica o geocronología).',
      'Evita bordes meteorizados, vetillas y contaminación (pintura, óxido del martillo) si es para análisis químico.',
      'Rotula dos veces: en la roca (marcador) y en la bolsa; usa un código único (iniciales-año-número).',
      'Registra en la libreta: código, coordenadas, unidad, litología y para qué es la muestra.',
      'Muestras orientadas: marca rumbo/manteo de una cara y una flecha antes de extraerla.',
      'Fotografía el punto de muestreo con escala y norte.',
    ]],
  ] },
  { id: 'seguridad', cat: 'terreno', t: 'Seguridad en terreno', r: 'Lo mínimo antes de salir.', b: [
    ['ul', [
      'Avisa ruta y hora de regreso; no trabajes solo en zonas aisladas.',
      'Lentes de seguridad al usar martillo; nunca golpees martillo contra martillo.',
      'Agua, protección solar, abrigo y botiquín. En altura, ojo con la puna y el frío nocturno.',
      'Revisa el clima y el estado de caminos; las quebradas pueden tener crecidas repentinas.',
      'No te pongas bajo taludes inestables ni al pie de cortes de camino.',
      'Lleva mapa y GPS con batería extra; descarga los mapas para usarlos sin señal.',
    ]],
  ] },

  // ---------------- MINERALOGÍA ----------------
  { id: 'propiedades-minerales', cat: 'mineralogia', t: 'Propiedades físicas en mano', r: 'Qué mirar para identificar un mineral sin laboratorio.', b: [
    ['tb', ['Propiedad', 'Cómo se observa'], [
      ['Color', 'Útil pero engañoso: impurezas cambian el color. Mira superficie fresca.'],
      ['Raya', 'Color del polvo sobre porcelana sin esmaltar. Muy diagnóstica en óxidos y sulfuros.'],
      ['Brillo', 'Metálico, vítreo, resinoso, nacarado, sedoso, terroso.'],
      ['Dureza', 'Escala de Mohs: compara con uña, moneda, vidrio y cortaplumas.'],
      ['Clivaje / fractura', 'Planos de rotura regulares (número y ángulos) o fractura concoidea/irregular.'],
      ['Hábito', 'Forma del cristal o agregado: prismático, tabular, acicular, botroidal, masivo.'],
      ['Otras', 'Magnetismo, reacción con HCl, sabor (halita), peso (barita, galena), maclas.'],
    ]],
    ['fig', 'clivaje'],
  ] },
  { id: 'mohs', cat: 'mineralogia', t: 'Escala de Mohs y referencias', r: 'Dureza relativa con objetos de terreno.', b: [
    ['tb', ['Dureza', 'Mineral', 'Referencia'], [
      ['1', 'Talco', 'Se raya con la uña, tacto jabonoso'], ['2', 'Yeso', 'Se raya con la uña (≈2,5)'],
      ['3', 'Calcita', 'Se raya con moneda de cobre (≈3,5)'], ['4', 'Fluorita', 'Se raya fácil con cortaplumas'],
      ['5', 'Apatito', 'Se raya con cortaplumas (≈5,5)'], ['6', 'Ortoclasa', 'Raya el vidrio (≈5,5) con dificultad'],
      ['7', 'Cuarzo', 'Raya el vidrio y el acero con facilidad'], ['8', 'Topacio', '—'], ['9', 'Corindón', '—'], ['10', 'Diamante', '—'],
    ]],
    ['tip', 'Al rayar, limpia el polvo con el dedo: a veces lo que parece raya es solo polvo del objeto más blando.'],
  ] },
  { id: 'minerales-formadores', cat: 'mineralogia', t: 'Minerales formadores de roca', r: 'Los que verás en casi todas las rocas.', b: [
    ['tb', ['Mineral', 'Claves en mano'], [
      ['Cuarzo', 'Vítreo, sin clivaje, fractura concoidea, dureza 7, gris translúcido.'],
      ['Feldespato potásico', 'Rosado a blanco, dos clivajes a ~90°, macla de Carlsbad, a veces pertitas.'],
      ['Plagioclasa', 'Blanca a gris, maclado polisintético (estrías finas paralelas en caras de clivaje).'],
      ['Biotita', 'Mica negra a café, láminas flexibles, un clivaje perfecto.'],
      ['Muscovita', 'Mica incolora a plateada, láminas flexibles y brillantes.'],
      ['Hornblenda', 'Negra a verde oscura, prismática, dos clivajes a ~56° y 124°.'],
      ['Piroxeno', 'Verde oscuro a negro, prismas cortos, dos clivajes a ~90°.'],
      ['Olivino', 'Verde oliva, vítreo, granular, sin clivaje marcado; típico en basaltos.'],
      ['Calcita', 'Dureza 3, tres clivajes romboédricos, efervesce con HCl en frío.'],
      ['Clorita', 'Verde, escamosa, blanda, producto de alteración de máficos.'],
      ['Epidota', 'Verde pistacho, en vetillas o reemplazando plagioclasa; alteración propilítica.'],
      ['Granate', 'Cristales equidimensionales (dodecaedros), rojizos a café, dureza ~7.'],
    ]],
  ] },
  { id: 'hcl', cat: 'mineralogia', t: 'Prueba de ácido clorhídrico', r: 'Distinguir calcita, dolomita y otros carbonatos.', b: [
    ['ul', [
      'HCl diluido (≈10 %) en frío: la calcita efervesce de inmediato y con fuerza.',
      'Dolomita: reacción débil o nula en frío; mejora si raspas y haces polvo.',
      'Malaquita y azurita (carbonatos de cobre) también reaccionan.',
      'Una roca puede reaccionar solo en la matriz o en vetillas: indica dónde está el carbonato.',
    ]],
    ['tip', 'Usa una gota y obsérvala con la lupa; muchas gotas sobre una muestra para análisis la contaminan.'],
  ] },
  { id: 'minerales-mena', cat: 'mineralogia', t: 'Sulfuros y óxidos comunes', r: 'Minerales metálicos frecuentes en Chile.', b: [
    ['tb', ['Mineral', 'Color', 'Raya', 'Claves'], [
      ['Pirita', 'Amarillo latón pálido', 'Negra verdosa', 'Dura (6–6,5), cubos, no se raya con cortaplumas.'],
      ['Calcopirita', 'Amarillo latón intenso', 'Negra verdosa', 'Blanda (3,5–4), se raya con cortaplumas, iridiscente al alterarse.'],
      ['Bornita', 'Bronce con pátina púrpura-azul', 'Gris negra', 'Iridiscencia "cola de pavo real".'],
      ['Calcosina', 'Gris plomo', 'Gris oscura', 'Blanda, sectil; zona de enriquecimiento.'],
      ['Molibdenita', 'Gris azulado plateado', 'Gris verdosa', 'Muy blanda, tacto grasoso, láminas flexibles.'],
      ['Magnetita', 'Negra', 'Negra', 'Fuertemente magnética, dureza ~6.'],
      ['Hematita', 'Gris acero a rojiza', 'Roja a pardo rojiza', 'Especularita: láminas brillantes.'],
      ['Goethita / limonita', 'Café amarillento', 'Amarillo pardo', 'Terrosa, producto de oxidación de sulfuros.'],
      ['Crisocola', 'Celeste a verde azulado', 'Blanca', 'Opaca, se pega a la lengua; óxido de cobre.'],
      ['Malaquita', 'Verde intenso', 'Verde claro', 'Botroidal o fibrosa, efervesce con HCl.'],
      ['Atacamita', 'Verde oscuro', 'Verde manzana', 'Cristales aciculares; típica del Norte Grande.'],
    ]],
  ] },

  // ---------------- PETROLOGÍA ÍGNEA ----------------
  { id: 'texturas-igneas', cat: 'ignea', t: 'Texturas ígneas', r: 'Qué dice la textura sobre el enfriamiento.', b: [
    ['fig', 'texturasIgneas'],
    ['tb', ['Textura', 'Descripción', 'Interpretación'], [
      ['Fanerítica', 'Cristales visibles a simple vista', 'Enfriamiento lento, en profundidad (plutónica).'],
      ['Afanítica', 'Cristales no visibles a ojo', 'Enfriamiento rápido (volcánica o hipabisal fina).'],
      ['Porfídica', 'Fenocristales en masa fundamental fina', 'Dos etapas de enfriamiento.'],
      ['Vítrea', 'Vidrio sin cristales (obsidiana)', 'Enfriamiento muy rápido.'],
      ['Vesicular / amigdaloidal', 'Cavidades de gas, vacías o rellenas', 'Desgasificación cerca de la superficie.'],
      ['Pegmatítica', 'Cristales muy grandes (> 3 cm)', 'Fundido rico en volátiles, etapas tardías.'],
      ['Aplítica', 'Grano fino, sacaroidal, leucocrática', 'Diques tardíos pobres en volátiles.'],
      ['Piroclástica', 'Fragmentos de cristales, vidrio y líticos', 'Erupción explosiva.'],
    ]],
    ['h', 'Índice de color'],
    ['p', 'Porcentaje de minerales máficos (M): leucocrática < 35 %, mesocrática 35–65 %, melanocrática > 65 % (límites aproximados de uso común en terreno).'],
  ] },
  { id: 'qapf-plutonicas', cat: 'ignea', t: 'Clasificación de rocas plutónicas (QAPF)', r: 'Nombre según cuarzo, feldespato alcalino y plagioclasa.', b: [
    ['p', 'Se usa cuando los máficos son menos del 90 %. Se recalculan Q, A (feldespato alcalino) y P (plagioclasa) al 100 % y se ubica la roca en el diagrama.'],
    ['fig', 'qapf'],
    ['tb', ['Roca', 'Cuarzo (Q)', 'Plagioclasa en feldespatos P/(A+P)'], [
      ['Granito de feldespato alcalino', '20–60 %', '< 10 %'],
      ['Sienogranito', '20–60 %', '10–35 %'],
      ['Monzogranito', '20–60 %', '35–65 %'],
      ['Granodiorita', '20–60 %', '65–90 %'],
      ['Tonalita', '20–60 %', '> 90 %'],
      ['Cuarzosienita / cuarzomonzonita / cuarzomonzodiorita', '5–20 %', '10–35 / 35–65 / 65–90 %'],
      ['Sienita / monzonita / monzodiorita', '< 5 %', '10–35 / 35–65 / 65–90 %'],
      ['Diorita o gabro', '< 5 %', '> 90 % (diorita: Pl sódica, pocos máficos; gabro: Pl cálcica, Px)'],
    ]],
    ['tip', 'En terreno el error más común es confundir feldespato potásico blanco con plagioclasa: busca las estrías del maclado en la plagioclasa con la lupa.'],
  ] },
  { id: 'volcanicas', cat: 'ignea', t: 'Rocas volcánicas', r: 'Equivalentes volcánicos y cómo reconocerlos.', b: [
    ['tb', ['Volcánica', 'Equivalente plutónico', 'En terreno'], [
      ['Riolita', 'Granito', 'Clara (rosada, gris clara), fenocristales de Qz y Kfs, a veces bandeada (flujo).'],
      ['Dacita', 'Granodiorita / tonalita', 'Gris, fenocristales de Pl, Hbl, Bt y a veces Qz.'],
      ['Andesita', 'Diorita', 'Gris a gris oscura o morada, fenocristales de Pl y Px/Hbl; muy común en Chile.'],
      ['Basalto', 'Gabro', 'Negra, densa, a veces vesicular, olivino y Px; afanítica.'],
      ['Traquita', 'Sienita', 'Clara, rica en feldespato alcalino, textura traquítica.'],
    ]],
    ['p', 'Sin análisis químico el nombre es tentativo: en terreno se usan términos como "andesita porfídica" o "lava de composición intermedia".'],
  ] },
  { id: 'piroclasticas', cat: 'ignea', t: 'Rocas piroclásticas', r: 'Clasificación por tamaño de fragmentos.', b: [
    ['tb', ['Fragmento', 'Tamaño', 'Depósito / roca'], [
      ['Ceniza', '< 2 mm', 'Toba (tufo)'],
      ['Lapilli', '2–64 mm', 'Toba de lapilli / lapillita'],
      ['Bloques y bombas', '> 64 mm', 'Brecha piroclástica (bloques angulosos) o aglomerado (bombas)'],
    ]],
    ['ul', [
      'Ignimbrita: depósito de flujo piroclástico, mal seleccionado, con pómez y fiammes; puede estar soldada.',
      'Fiamme: pómez aplastada en forma de llama, indica soldamiento.',
      'Depósitos de caída: buena selección, mantean la topografía, gradación normal.',
      'Oleadas (surges): laminación cruzada, estratificación de bajo ángulo.',
    ]],
  ] },
  { id: 'cuerpos-igneos', cat: 'ignea', t: 'Formas de yacimiento', r: 'Cuerpos intrusivos y volcánicos.', b: [
    ['fig', 'cuerpos'],
    ['tb', ['Cuerpo', 'Descripción'], [
      ['Batolito', 'Intrusivo de gran extensión (> 100 km²), suma de muchos plutones.'],
      ['Stock', 'Intrusivo menor a 100 km², a menudo cúpula de un batolito.'],
      ['Dique', 'Cuerpo tabular que corta la estratificación o estructura de la roca de caja.'],
      ['Filón manto (sill)', 'Cuerpo tabular concordante con la estratificación.'],
      ['Lacolito', 'Intrusión concordante que abomba las capas superiores.'],
      ['Domo', 'Cuerpo de lava viscosa que se acumula sobre el conducto.'],
      ['Colada', 'Flujo de lava; base y techo autobrechizados, centro masivo.'],
    ]],
    ['tip', 'En el contacto de un intrusivo busca borde enfriado (más fino) en el intrusivo y aureola de contacto (hornfels) en la roca de caja.'],
  ] },

  // ---------------- PETROLOGÍA SEDIMENTARIA ----------------
  { id: 'wentworth', cat: 'sedimentaria', t: 'Escala granulométrica (Udden–Wentworth)', r: 'Tamaños de grano y nombres de rocas clásticas.', b: [
    ['fig', 'wentworth'],
    ['tb', ['Clase', 'Tamaño', 'Roca'], [
      ['Bloque', '> 256 mm', 'Conglomerado o brecha'],
      ['Bolón (guijarro grueso)', '64–256 mm', 'Conglomerado o brecha'],
      ['Guijarro', '4–64 mm', 'Conglomerado o brecha'],
      ['Gránulo', '2–4 mm', 'Conglomerado fino'],
      ['Arena muy gruesa a muy fina', '2 mm – 62,5 µm', 'Arenisca'],
      ['Limo', '62,5–3,9 µm', 'Limolita'],
      ['Arcilla', '< 3,9 µm', 'Arcillolita; lutita si es fisible'],
    ]],
    ['tip', 'En terreno: la arena se ve a simple vista; el limo cruje entre los dientes pero no se ve; la arcilla se siente suave.'],
  ] },
  { id: 'texturas-sedimentarias', cat: 'sedimentaria', t: 'Selección, redondez y madurez', r: 'Atributos texturales y su significado.', b: [
    ['ul', [
      'Selección: buena (granos de tamaño similar) a mala (gran variedad). Mejora con el transporte y el retrabajo.',
      'Redondez: anguloso, subanguloso, subredondeado, redondeado, bien redondeado. Aumenta con la distancia de transporte.',
      'Esfericidad: qué tan parecido a una esfera es el grano; depende también de la forma original.',
      'Fábrica: clasto-soportada (los clastos se tocan) o matriz-soportada.',
      'Madurez textural: inmadura (mal seleccionada, angulosa, con matriz) a supermadura.',
      'Madurez composicional: proporción de cuarzo y fragmentos estables frente a feldespatos y líticos.',
    ]],
    ['fig', 'seleccion'],
  ] },
  { id: 'areniscas', cat: 'sedimentaria', t: 'Clasificación de areniscas', r: 'Según cuarzo, feldespato y fragmentos líticos.', b: [
    ['tb', ['Tipo', 'Composición dominante'], [
      ['Cuarzoarenita', '> 90 % cuarzo'],
      ['Arcosa', 'Feldespato > fragmentos líticos, con > 25 % de feldespato'],
      ['Litoarenita', 'Fragmentos líticos > feldespato, con > 25 % de líticos'],
      ['Subarcosa / sublitoarenita', 'Entre 75–90 % de cuarzo'],
      ['Grauvaca (wacka)', 'Más de ~15 % de matriz fina'],
    ]],
    ['p', 'Clasificación tipo Folk/Pettijohn simplificada para terreno; los límites exactos varían según el autor.'],
  ] },
  { id: 'carbonatos', cat: 'sedimentaria', t: 'Rocas carbonatadas (Dunham)', r: 'Clasificación por textura deposicional.', b: [
    ['tb', ['Nombre', 'Criterio'], [
      ['Mudstone', 'Soportado por lodo, < 10 % de granos'],
      ['Wackestone', 'Soportado por lodo, > 10 % de granos'],
      ['Packstone', 'Soportado por granos, con lodo entre ellos'],
      ['Grainstone', 'Soportado por granos, sin lodo'],
      ['Boundstone', 'Componentes ligados durante el depósito (arrecifes, estromatolitos)'],
      ['Cristalina', 'Textura deposicional no reconocible'],
    ]],
    ['ul', ['Granos comunes: bioclastos, ooides, peloides, intraclastos.', 'Usa HCl para confirmar calcita y diferenciar de dolomita.']],
  ] },
  { id: 'estructuras-sedimentarias', cat: 'sedimentaria', t: 'Estructuras sedimentarias', r: 'Estructuras útiles para ambiente y polaridad.', b: [
    ['fig', 'estructurasSed'],
    ['tb', ['Estructura', 'Indica'], [
      ['Estratificación cruzada', 'Migración de dunas o ondulas; dirección de paleocorriente. Las láminas se curvan tangentes a la base.'],
      ['Ondulitas (ripples)', 'Corrientes (asimétricas) u oleaje (simétricas).'],
      ['Gradación normal', 'Pérdida de energía (turbiditas); grano fino hacia el techo.'],
      ['Grietas de desecación', 'Exposición subaérea; se abren hacia el techo.'],
      ['Marcas de base (flute, groove)', 'Erosión por corrientes; en la base de la capa, indican dirección.'],
      ['Estructuras de carga y llama', 'Deformación de sedimento blando; las llamas apuntan hacia arriba.'],
      ['Bioturbación', 'Actividad de organismos; puede borrar la laminación.'],
      ['Laminación paralela', 'Régimen de flujo alto o decantación tranquila.'],
    ]],
    ['tip', 'Para saber si la secuencia está invertida usa criterios de polaridad: estratificación cruzada truncada en el techo, gradación, grietas de desecación y marcas de base.'],
  ] },
  { id: 'ambientes', cat: 'sedimentaria', t: 'Ambientes sedimentarios (resumen)', r: 'Asociaciones típicas para reconocerlos.', b: [
    ['tb', ['Ambiente', 'Rasgos típicos'], [
      ['Aluvial', 'Conglomerados mal seleccionados, flujos de detritos, color rojizo, canales.'],
      ['Fluvial', 'Canales con base erosiva, estratificación cruzada, secuencias granodecrecientes, llanuras de inundación finas.'],
      ['Eólico', 'Areniscas muy bien seleccionadas, estratificación cruzada de gran escala, granos esmerilados.'],
      ['Lacustre', 'Laminación fina, lutitas, carbonatos, evaporitas en climas áridos.'],
      ['Deltaico', 'Secuencias granocrecientes, mezcla de rasgos fluviales y marinos.'],
      ['Litoral / playa', 'Arenas bien seleccionadas, laminación de bajo ángulo, ondulitas simétricas, fósiles marinos.'],
      ['Plataforma marina', 'Areniscas y lutitas bioturbadas, carbonatos, fósiles abundantes.'],
      ['Marino profundo', 'Turbiditas (secuencias de Bouma), lutitas pelágicas, cherts.'],
    ]],
  ] },

  // ---------------- PETROLOGÍA METAMÓRFICA ----------------
  { id: 'tipos-metamorfismo', cat: 'metamorfica', t: 'Tipos de metamorfismo', r: 'Según el contexto de presión y temperatura.', b: [
    ['tb', ['Tipo', 'Contexto', 'Rocas típicas'], [
      ['Regional (orogénico)', 'Grandes áreas, presión y temperatura con deformación', 'Pizarra, filita, esquisto, gneis'],
      ['De contacto', 'Alrededor de intrusivos, alta T y baja P', 'Hornfels, skarn, mármol'],
      ['Dinámico (cataclástico)', 'Zonas de falla y cizalle', 'Cataclasita, milonita'],
      ['De fondo oceánico (hidrotermal)', 'Dorsales, circulación de agua de mar', 'Metabasaltos, espilitas'],
      ['De subducción (alta P/baja T)', 'Zonas de subducción', 'Esquistos azules, eclogitas'],
      ['De soterramiento', 'Cuencas profundas sin deformación fuerte', 'Rocas con zeolitas y prehnita-pumpellyita'],
    ]],
  ] },
  { id: 'texturas-metamorficas', cat: 'metamorfica', t: 'Texturas y foliación', r: 'Cómo nombrar la roca por su fábrica.', b: [
    ['fig', 'texturasMeta'],
    ['tb', ['Roca', 'Fábrica', 'Grado'], [
      ['Pizarra', 'Clivaje pizarroso, grano muy fino, se parte en lajas', 'Bajo'],
      ['Filita', 'Foliación con brillo satinado (micas finas), a veces crenulada', 'Bajo'],
      ['Esquisto', 'Esquistosidad marcada, micas visibles, minerales índice', 'Medio'],
      ['Gneis', 'Bandeamiento de minerales claros y oscuros, grano grueso', 'Alto'],
      ['Migmatita', 'Mezcla de partes fundidas (leucosoma) y residuales', 'Muy alto (fusión parcial)'],
      ['Hornfels', 'Masiva, grano fino, dura, sin foliación', 'Contacto'],
      ['Mármol', 'Granoblástica de calcita o dolomita, efervesce con HCl', 'Variable'],
      ['Cuarcita', 'Granoblástica de cuarzo, muy dura, se rompe a través de los granos', 'Variable'],
      ['Milonita', 'Foliación fina con porfiroclastos y reducción de grano', 'Zona de cizalle dúctil'],
    ]],
    ['tip', 'Los porfiroclastos σ y δ en milonitas indican el sentido de cizalle: mira hacia dónde se inclinan las colas respecto de la foliación.'],
  ] },
  { id: 'facies-metamorficas', cat: 'metamorfica', t: 'Facies metamórficas', r: 'Asociaciones minerales y condiciones aproximadas.', b: [
    ['fig', 'facies'],
    ['tb', ['Facies', 'Condiciones', 'Minerales en metabasitas'], [
      ['Zeolitas', 'Baja T y P', 'Zeolitas, clorita'],
      ['Prehnita–pumpellyita', 'Baja T, P baja a media', 'Prehnita, pumpellyita, clorita'],
      ['Esquistos verdes', 'T baja a media', 'Clorita, epidota, actinolita, albita'],
      ['Anfibolita', 'T media a alta', 'Hornblenda, plagioclasa, ± granate'],
      ['Granulita', 'T alta', 'Ortopiroxeno, clinopiroxeno, plagioclasa'],
      ['Esquistos azules', 'P alta, T baja', 'Glaucofano, lawsonita'],
      ['Eclogita', 'P muy alta', 'Granate y onfacita'],
      ['Hornfels (corneanas)', 'P baja, T variable (contacto)', 'Según el protolito'],
    ]],
  ] },
  { id: 'minerales-indice', cat: 'metamorfica', t: 'Minerales índice (pelitas)', r: 'Secuencia barroviana de grado creciente.', b: [
    ['p', 'En rocas pelíticas el grado aumenta según la aparición de: clorita → biotita → granate → estaurolita → cianita → sillimanita. La línea donde aparece un mineral se llama isógrada.'],
    ['ul', ['Andalucita (quiastolita): típica de metamorfismo de contacto, baja presión.', 'Cianita: presión media a alta; cristales azulados tabulares.', 'Sillimanita: alta temperatura; fibrosa (fibrolita).']],
  ] },
  { id: 'protolitos', cat: 'metamorfica', t: 'Protolitos', r: 'De qué roca viene cada metamórfica.', b: [
    ['tb', ['Protolito', 'Roca metamórfica'], [
      ['Lutita / pelita', 'Pizarra → filita → esquisto micáceo → gneis'],
      ['Arenisca cuarzosa', 'Cuarcita'], ['Caliza / dolomía', 'Mármol'],
      ['Basalto / gabro', 'Esquisto verde → anfibolita → granulita o eclogita'],
      ['Granito', 'Ortogneis'], ['Carbonato + intrusivo + fluidos', 'Skarn'],
    ]],
    ['p', 'Prefijos: orto- (protolito ígneo), para- (protolito sedimentario), meta- (antepuesto al nombre de la roca original: metabasalto, metarenisca).'],
  ] },

  // ---------------- ESTRATIGRAFÍA ----------------
  { id: 'principios', cat: 'estratigrafia', t: 'Principios de la estratigrafía', r: 'Las reglas básicas de la cronología relativa.', b: [
    ['fig', 'principios'],
    ['tb', ['Principio', 'Enunciado'], [
      ['Superposición', 'En una secuencia no deformada, las capas de abajo son más antiguas.'],
      ['Horizontalidad original', 'Los sedimentos se depositan en capas casi horizontales.'],
      ['Continuidad lateral', 'Una capa se extiende lateralmente hasta acuñarse o cambiar de facies.'],
      ['Relaciones de corte', 'Lo que corta (falla, dique) es más joven que lo cortado.'],
      ['Inclusiones', 'Los fragmentos incluidos son más antiguos que la roca que los contiene.'],
      ['Sucesión faunística', 'Los fósiles se suceden en un orden reconocible y sirven para correlacionar.'],
      ['Actualismo', 'Los procesos actuales ayudan a interpretar los del pasado.'],
    ]],
  ] },
  { id: 'contactos', cat: 'estratigrafia', t: 'Contactos y discordancias', r: 'Tipos de límites entre unidades.', b: [
    ['fig', 'contactos'],
    ['tb', ['Contacto', 'Características'], [
      ['Concordante', 'Capas paralelas, sin hiato importante.'],
      ['Discordancia angular', 'Capas inferiores inclinadas o plegadas, truncadas por capas superiores con otra actitud.'],
      ['Disconformidad', 'Capas paralelas con una superficie de erosión entre ellas (relieve, paleosuelos, conglomerado basal).'],
      ['Paraconformidad', 'Capas paralelas sin erosión visible; el hiato se detecta con fósiles o edades.'],
      ['Inconformidad (no conformidad)', 'Rocas sedimentarias o volcánicas sobre rocas ígneas o metamórficas erosionadas.'],
      ['Intrusivo', 'El cuerpo corta la roca de caja; aureola y borde enfriado.'],
      ['Por falla', 'Unidades separadas por una falla; revisa milonitas, brechas o estrías.'],
      ['Transicional', 'Cambio gradual de una litología a otra.'],
    ]],
  ] },
  { id: 'unidades', cat: 'estratigrafia', t: 'Unidades estratigráficas', r: 'Lito-, crono-, geocrono- y bioestratigrafía.', b: [
    ['tb', ['Tipo', 'Jerarquía', 'Se basa en'], [
      ['Litoestratigráfica', 'Supergrupo › Grupo › Formación › Miembro › Capa', 'Características litológicas; la Formación es la unidad básica y debe ser cartografiable.'],
      ['Cronoestratigráfica', 'Eonotema › Eratema › Sistema › Serie › Piso', 'Rocas formadas durante un intervalo de tiempo.'],
      ['Geocronológica', 'Eón › Era › Período › Época › Edad', 'El tiempo mismo (equivalente a la anterior).'],
      ['Bioestratigráfica', 'Biozonas (de extensión, de asociación, de abundancia…)', 'Contenido fósil.'],
    ]],
    ['p', 'Ejemplo: "rocas del Sistema Jurásico" (cronoestratigrafía) se formaron durante el "Período Jurásico" (geocronología). Se dice Jurásico Superior para rocas y Tardío para tiempo.'],
  ] },
  { id: 'columna', cat: 'estratigrafia', t: 'Levantar una columna estratigráfica', r: 'Pasos para medir y dibujar una sección.', b: [
    ['ol', [
      'Elige una traza continua, bien expuesta y perpendicular al rumbo de las capas.',
      'Mide espesores con báculo de Jacob o cinta; corrige por manteo si mides en la pendiente.',
      'Describe cada unidad: litología, color, grano, estructuras, fósiles, contactos.',
      'Registra la actitud (rumbo/manteo) cada cierto tramo.',
      'Dibuja la columna con el ancho según el tamaño de grano (perfil de meteorización).',
      'Marca muestras, fotos y criterios de techo y base.',
    ]],
    ['h', 'Espesor real'],
    ['p', 'Si mides en un terreno horizontal perpendicular al rumbo: espesor real = ancho de afloramiento × sen(manteo).'],
  ] },
  { id: 'facies', cat: 'estratigrafia', t: 'Facies y correlación', r: 'Cambios laterales y cómo correlacionar.', b: [
    ['ul', [
      'Facies: conjunto de rasgos (litología, estructuras, fósiles) que reflejan un ambiente de depósito.',
      'Ley de Walther: en una sucesión continua, las facies que se apilan verticalmente se depositaron lado a lado en la horizontal.',
      'Correlación litológica: por capas guía distintivas (tobas, niveles de conglomerado, calizas).',
      'Correlación bioestratigráfica: por fósiles guía de corta duración y amplia distribución.',
      'Correlación cronológica: por edades radiométricas o marcadores como tobas datadas.',
    ]],
  ] },

  // ---------------- GEOLOGÍA ESTRUCTURAL ----------------
  { id: 'rumbo-manteo', cat: 'estructural', t: 'Rumbo, manteo y notación', r: 'Cómo medir y anotar planos y líneas.', b: [
    ['fig', 'rumboManteo'],
    ['ul', [
      'Rumbo: dirección de la línea horizontal contenida en el plano.',
      'Manteo: ángulo entre el plano y la horizontal, medido perpendicular al rumbo (0–90°).',
      'Dirección de manteo: azimut hacia donde inclina el plano (rumbo + 90° con la regla de la mano derecha).',
    ]],
    ['tb', ['Notación', 'Ejemplo', 'Lectura'], [
      ['Cuadrantes', 'N30E/45SE', 'Rumbo N30°E, mantea 45° al SE.'],
      ['Azimutal con RHR', '030/45', 'Rumbo 030°; con la mano derecha, el manteo queda a la derecha (hacia 120°).'],
      ['Dirección de manteo', '45/120', 'Mantea 45° hacia el azimut 120°.'],
      ['Línea (plunge/trend)', '25→210', 'Inmersión 25° hacia el azimut 210°.'],
    ]],
    ['tip', 'Elige una notación al comenzar la campaña y úsala siempre; anota en la libreta cuál es.'],
  ] },
  { id: 'fallas', cat: 'estructural', t: 'Tipos de fallas', r: 'Según el movimiento relativo de los bloques.', b: [
    ['fig', 'fallas'],
    ['tb', ['Falla', 'Movimiento', 'Esfuerzo asociado'], [
      ['Normal', 'Bloque colgante baja respecto del yacente', 'Extensión (σ1 vertical)'],
      ['Inversa', 'Bloque colgante sube; manteo > 45°', 'Compresión (σ3 vertical)'],
      ['Corrimiento', 'Falla inversa de bajo ángulo (< 45°)', 'Compresión'],
      ['Rumbo (dextral)', 'Desplazamiento horizontal; el bloque opuesto se mueve a la derecha', 'σ2 vertical'],
      ['Rumbo (sinistral)', 'El bloque opuesto se mueve a la izquierda', 'σ2 vertical'],
      ['Oblicua', 'Combina componentes de rumbo y de manteo', '—'],
    ]],
    ['p', 'Bloque colgante: el que queda sobre el plano de falla. Bloque yacente: el que queda bajo el plano.'],
  ] },
  { id: 'indicadores-cinematicos', cat: 'estructural', t: 'Indicadores cinemáticos', r: 'Cómo saber hacia dónde se movió una falla.', b: [
    ['fig', 'cinematicos'],
    ['h', 'Régimen frágil'],
    ['ul', [
      'Estrías y surcos: dan la dirección del movimiento, no el sentido.',
      'Escalones (steps) de minerales fibrosos: el bloque faltante se movió hacia donde "baja" el escalón al pasar la mano suavemente.',
      'Fracturas de Riedel (R, R′): forman ángulos característicos con el plano de falla.',
      'Marcadores desplazados: capas, diques o vetas cortados.',
      'Pliegues de arrastre: la curvatura de las capas junto a la falla indica el sentido.',
    ]],
    ['h', 'Régimen dúctil (zonas de cizalle)'],
    ['ul', [
      'Porfiroclastos σ y δ: las colas indican el sentido de rotación.',
      'Estructuras S-C: el ángulo entre la foliación S y las bandas de cizalle C.',
      'Mica-fish y bandas de cizalle C′.',
      'Pliegues asimétricos y en vaina.',
    ]],
    ['tip', 'Usa varios indicadores independientes; uno solo puede engañar.'],
  ] },
  { id: 'pliegues', cat: 'estructural', t: 'Pliegues', r: 'Partes y clasificación.', b: [
    ['fig', 'pliegues'],
    ['ul', [
      'Charnela: zona de máxima curvatura. Línea de charnela (eje): su orientación se mide como línea.',
      'Flancos: partes menos curvadas a cada lado.',
      'Plano axial: une las líneas de charnela de capas sucesivas.',
      'Antiforme / sinforme: cierra hacia arriba / hacia abajo (geometría).',
      'Anticlinal / sinclinal: con rocas más antiguas / más jóvenes en el núcleo (requiere conocer la polaridad).',
    ]],
    ['tb', ['Clasificación', 'Tipos'], [
      ['Por ángulo entre flancos', 'Suave (> 120°), abierto (70–120°), cerrado (30–70°), apretado (< 30°), isoclinal (≈ 0°)'],
      ['Por plano axial', 'Recto (vertical), inclinado, volcado, recumbente (horizontal)'],
      ['Por inmersión del eje', 'Horizontal, con inmersión, vertical'],
      ['Por forma', 'Cilíndrico, cónico, en caja (kink), chevron, en vaina'],
    ]],
    ['tip', 'Los pliegues parásitos en S, Z y M ayudan a ubicarte en la estructura mayor: M en la charnela; S y Z en los flancos opuestos.'],
  ] },
  { id: 'fabricas', cat: 'estructural', t: 'Foliaciones, lineaciones y diaclasas', r: 'Elementos planares y lineares que se miden.', b: [
    ['ul', [
      'S0: estratificación original. S1, S2…: foliaciones tectónicas sucesivas.',
      'Clivaje: plano de partición penetrativo en rocas de bajo grado.',
      'Lineación de intersección: intersección de dos superficies (S0 ∩ S1); suele ser paralela al eje de pliegues.',
      'Lineación mineral o de estiramiento: minerales alargados; indica la dirección del transporte en zonas de cizalle.',
      'Diaclasas: fracturas sin desplazamiento apreciable; suelen formar familias.',
      'Vetas y venillas: fracturas rellenas; la apertura y fibras indican la dirección de extensión.',
      'Estilolitos: superficies dentadas de disolución; los "dientes" apuntan a σ1.',
    ]],
  ] },
  { id: 'red-estereografica', cat: 'estructural', t: 'Red estereográfica (resumen)', r: 'Cómo leer polos y planos.', b: [
    ['ul', [
      'Se usa el hemisferio inferior y, en geología estructural, la red de igual área (Schmidt) para estadística.',
      'Un plano se dibuja como un círculo máximo; su polo es el punto a 90° del plano.',
      'Una línea se representa como un punto según su dirección e inmersión.',
      'El eje de un pliegue cilíndrico (β) es el polo del círculo máximo que mejor ajusta los polos de los flancos (diagrama π).',
      'La intersección de dos planos es el punto donde se cruzan sus círculos máximos.',
    ]],
  ] },

  // ---------------- GEOLOGÍA ECONÓMICA ----------------
  { id: 'alteracion-hidrotermal', cat: 'economica', t: 'Alteración hidrotermal', r: 'Tipos de alteración y sus minerales en mano.', b: [
    ['tb', ['Alteración', 'Minerales', 'En terreno'], [
      ['Potásica', 'Feldespato K, biotita secundaria, magnetita, ± anhidrita', 'Biotita fina reemplazando máficos, Kfs rosado en vetillas y halos; núcleo de pórfidos.'],
      ['Fílica (cuarzo-sericita)', 'Cuarzo, sericita (muscovita fina), pirita', 'Roca blanqueada, sericita brillante, pirita diseminada y en vetillas.'],
      ['Argílica intermedia', 'Caolinita, esmectita, illita, clorita', 'Feldespatos terrosos y blandos, roca blanca a verdosa.'],
      ['Argílica avanzada', 'Alunita, pirofilita, dickita, caolinita, cuarzo', 'Muy blanca, dura y silícea o arcillosa; ambientes de alta sulfuración.'],
      ['Propilítica', 'Clorita, epidota, calcita, albita, pirita', 'Tonos verdes; epidota pistacho; halo externo de los sistemas.'],
      ['Sílice (silicificación)', 'Cuarzo, calcedonia, sílice oquerosa', 'Roca dura y vítrea; vuggy silica en alta sulfuración.'],
      ['Skarn (calcosilicatada)', 'Granate, piroxeno, epidota, actinolita', 'En contacto de intrusivos con rocas carbonatadas.'],
    ]],
    ['tip', 'Registra qué mineral reemplaza a cuál (por ejemplo, biotita sobre hornblenda) y si la alteración es penetrativa, selectiva o en halos de vetillas.'],
  ] },
  { id: 'porfidos', cat: 'economica', t: 'Pórfidos cupríferos', r: 'El tipo de yacimiento más importante de Chile.', b: [
    ['fig', 'porfido'],
    ['ul', [
      'Asociados a intrusivos porfídicos de composición intermedia a félsica, en arcos magmáticos.',
      'Mineralización diseminada y en stockwork de calcopirita, bornita, pirita y molibdenita.',
      'Zonación de alteración típica: potásica en el núcleo, fílica sobreimpuesta, propilítica en el borde y argílica avanzada en la parte alta (litocapa).',
      'Vetillas tempranas sin halo (tipo A, de cuarzo; EB, de biotita), tipo B (cuarzo con molibdenita en la sutura) y tardías tipo D (pirita con halo sericítico).',
      'Franjas en Chile: Paleoceno–Eoceno temprano, Eoceno tardío–Oligoceno temprano (la más rica) y Mioceno–Plioceno.',
    ]],
  ] },
  { id: 'otros-yacimientos', cat: 'economica', t: 'Otros tipos de yacimientos', r: 'IOCG, epitermales, skarn y más.', b: [
    ['tb', ['Tipo', 'Rasgos clave'], [
      ['IOCG (óxido de Fe–Cu–Au)', 'Magnetita y/o hematita con calcopirita y oro; controlados por fallas; Cordillera de la Costa (Jurásico–Cretácico).'],
      ['Hierro tipo Kiruna (IOA)', 'Cuerpos masivos de magnetita y apatito; franja ferrífera de la Cordillera de la Costa.'],
      ['Estratoligados de Cu (tipo manto)', 'Mineralización concordante en rocas volcánicas o sedimentarias jurásicas y cretácicas.'],
      ['Epitermal de alta sulfuración', 'Sílice oquerosa, alunita, enargita; cerca de fuentes magmáticas.'],
      ['Epitermal de baja sulfuración', 'Vetas de cuarzo bandeado, coloforme y crustiforme, adularia, oro y plata.'],
      ['Skarn', 'Granate y piroxeno con sulfuros en contacto intrusivo-carbonato.'],
      ['Placeres', 'Oro u otros minerales densos concentrados en depósitos aluviales.'],
    ]],
  ] },
  { id: 'oxidacion-supergena', cat: 'economica', t: 'Oxidación y enriquecimiento supérgeno', r: 'Perfil de meteorización de sulfuros.', b: [
    ['fig', 'supergeno'],
    ['tb', ['Zona', 'Minerales', 'Rasgos'], [
      ['Capa lixiviada (leached capping)', 'Limonitas: goethita, jarosita, hematita', 'Sin cobre; el tipo de limonita sugiere qué sulfuros había.'],
      ['Zona de óxidos', 'Crisocola, malaquita, atacamita, brocantita', 'Minerales verdes y celestes.'],
      ['Enriquecimiento secundario', 'Calcosina, covelina', 'Sulfuros de cobre reemplazando calcopirita y pirita; leyes altas.'],
      ['Zona primaria (hipógena)', 'Calcopirita, pirita, bornita', 'Mineralización original sin alterar.'],
    ]],
    ['tip', 'Jarosita (amarillo) suele indicar pirita abundante; hematita rojiza en relleno de cavidades puede indicar calcosina previa.'],
  ] },

  // ---------------- PALEONTOLOGÍA ----------------
  { id: 'fosilizacion', cat: 'paleontologia', t: 'Tipos de preservación', r: 'Cómo se conservan los organismos.', b: [
    ['tb', ['Tipo', 'Descripción'], [
      ['Partes duras originales', 'Conchas, huesos o dientes con su mineralogía original.'],
      ['Permineralización', 'Poros rellenos de minerales (madera silicificada, huesos).'],
      ['Reemplazo', 'El material original se sustituye por otro mineral (pirita, sílice, calcita).'],
      ['Molde externo', 'Impronta de la superficie exterior en el sedimento.'],
      ['Molde interno', 'Relleno del interior de una concha (útil para identificar charnelas y músculos).'],
      ['Carbonización', 'Película de carbono (hojas, organismos blandos).'],
      ['Icnofósiles', 'Huellas, galerías y pistas de actividad.'],
    ]],
  ] },
  { id: 'grupos-fosiles', cat: 'paleontologia', t: 'Grupos fósiles frecuentes', r: 'Claves para reconocerlos en terreno.', b: [
    ['fig', 'fosiles'],
    ['tb', ['Grupo', 'Claves'], [
      ['Ammonites', 'Concha enrollada con suturas complejas; excelentes fósiles guía del Mesozoico.'],
      ['Bivalvos', 'Dos valvas casi simétricas entre sí (espejo); muy comunes en el Jurásico y Cretácico de Chile.'],
      ['Braquiópodos', 'Dos valvas distintas entre sí pero simétricas respecto de un plano medio; abundantes en el Paleozoico.'],
      ['Gastrópodos', 'Concha enrollada helicoidal (caracoles).'],
      ['Belemnites', 'Rostro cilíndrico y macizo en forma de bala; Jurásico–Cretácico.'],
      ['Trilobites', 'Cuerpo en tres lóbulos longitudinales; solo Paleozoico.'],
      ['Corales', 'Colonias o individuos con septos radiales.'],
      ['Crinoideos', 'Tallos formados por discos (columnales) apilados.'],
      ['Plantas', 'Hojas carbonizadas, troncos permineralizados; frecuentes en depósitos continentales.'],
    ]],
  ] },
  { id: 'icnofosiles', cat: 'paleontologia', t: 'Icnofósiles', r: 'Trazas de actividad y su significado ambiental.', b: [
    ['fig', 'icnofosiles'],
    ['ul', [
      'Skolithos: tubos verticales; ambientes de alta energía (litoral).',
      'Cruziana: pistas de arrastre; plataforma somera bajo el nivel de oleaje.',
      'Zoophycos: galerías en espiral; ambientes más profundos y tranquilos.',
      'Nereites: pistas meandriformes; fondo marino profundo.',
      'Huellas de vertebrados: depósitos continentales, a menudo en llanuras de inundación.',
    ]],
    ['p', 'Las trazas fósiles casi nunca se transportan, por lo que reflejan el ambiente donde vivió el organismo.'],
  ] },
  { id: 'colecta-fosiles', cat: 'paleontologia', t: 'Colecta y registro de fósiles', r: 'Buenas prácticas y aspectos legales.', b: [
    ['ul', [
      'Registra posición estratigráfica exacta, coordenadas y foto in situ con escala.',
      'Indica si el fósil está en posición de vida o retrabajado.',
      'Envuelve cada ejemplar por separado; los moldes frágiles se consolidan con cuidado.',
      'En Chile los fósiles son patrimonio protegido por la Ley de Monumentos Nacionales: la extracción requiere permiso del Consejo de Monumentos Nacionales; en actividades docentes, fotografía y registra en vez de colectar.',
    ]],
  ] },
];
