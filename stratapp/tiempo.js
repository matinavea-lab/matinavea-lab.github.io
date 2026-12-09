// Escala del tiempo geológico — edades de la base en Ma según la Tabla Cronoestratigráfica Internacional (ICS) v2026/06.
// Colores según la Comisión del Mapa Geológico del Mundo (CCGM). [nivel, nombre, base (Ma), color, hijos]
window.STRAT = window.STRAT || {};
STRAT.TIME_VERSION = 'ICS v2026/06';
STRAT.TIME = [
  ['eon', 'Fanerozoico', '538,8', '#9AD9DD', [
    ['era', 'Cenozoico', '66,0', '#F2F91D', [
      ['per', 'Cuaternario', '2,58', '#F9F97F', [
        ['epo', 'Holoceno', '0,0117', '#FEF2E0'], ['epo', 'Pleistoceno', '2,58', '#FFF2AE']]],
      ['per', 'Neógeno', '23,04', '#FFE619', [
        ['epo', 'Plioceno', '5,333', '#FFFF99'], ['epo', 'Mioceno', '23,04', '#FFFF00']]],
      ['per', 'Paleógeno', '66,0', '#FD9A52', [
        ['epo', 'Oligoceno', '33,9', '#FEC07A'], ['epo', 'Eoceno', '56,0', '#FDB46C'], ['epo', 'Paleoceno', '66,0', '#FDA75F']]],
    ]],
    ['era', 'Mesozoico', '251,902', '#67C5CA', [
      ['per', 'Cretácico', '~143,1', '#7FC64E', [
        ['epo', 'Cretácico Superior / Tardío', '100,5', '#A6D84A'], ['epo', 'Cretácico Inferior / Temprano', '~143,1', '#8CCD57']]],
      ['per', 'Jurásico', '201,4', '#34B2C9', [
        ['epo', 'Jurásico Superior / Tardío', '161,5', '#B3E3EE'], ['epo', 'Jurásico Medio', '174,7', '#80CFD8'], ['epo', 'Jurásico Inferior / Temprano', '201,4', '#42AED0']]],
      ['per', 'Triásico', '251,902', '#812B92', [
        ['epo', 'Triásico Superior / Tardío', '~237', '#BD8CC3'], ['epo', 'Triásico Medio', '247,2', '#B168B1'], ['epo', 'Triásico Inferior / Temprano', '251,902', '#983999']]],
    ]],
    ['era', 'Paleozoico', '538,8', '#99C08D', [
      ['per', 'Pérmico', '298,9', '#F04028'], ['per', 'Carbonífero', '358,86', '#67A599'], ['per', 'Devónico', '419,62', '#CB8C37'],
      ['per', 'Silúrico', '443,1', '#B3E1B6'], ['per', 'Ordovícico', '486,85', '#009270'], ['per', 'Cámbrico', '538,8', '#7FA056'],
    ]],
  ]],
  ['eon', 'Proterozoico', '2500', '#F73563', [
    ['era', 'Neoproterozoico', '1000', '#FEB342', [['per', 'Ediacárico', '~635', '#FED96A'], ['per', 'Criogénico', '~720', '#FECC5C'], ['per', 'Tónico', '1000', '#FEBF4E']]],
    ['era', 'Mesoproterozoico', '1600', '#FDB462', [['per', 'Esténico', '1200', '#FED99A'], ['per', 'Ectásico', '1400', '#FDCC8A'], ['per', 'Calímico', '1600', '#FDC07A']]],
    ['era', 'Paleoproterozoico', '2500', '#F74370', [['per', 'Estatérico', '1800', '#F875A7'], ['per', 'Orosírico', '2050', '#F76898'], ['per', 'Riácico', '2300', '#F75B89'], ['per', 'Sidérico', '2500', '#F74F7C']]],
  ]],
  ['eon', 'Arcaico', '4031', '#F0047F', [
    ['era', 'Neoarcaico', '2800', '#F99BC1'], ['era', 'Mesoarcaico', '3200', '#F768A9'], ['era', 'Paleoarcaico', '3600', '#F4449F'], ['era', 'Eoarcaico', '4031', '#DA037F'],
  ]],
  ['eon', 'Hádico', '~4567', '#AE027E'],
];
