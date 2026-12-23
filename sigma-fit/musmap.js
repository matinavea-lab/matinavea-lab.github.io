// Mapa muscular de Sigma Fit: silueta de frente y espalda con los músculos de cada ejercicio
(function () {
  const R = {
    front: {
      hombros: [['e', 17, 27, 5, 4], ['e', 43, 27, 5, 4]], pecho: [['e', 25, 31.5, 6, 4.5], ['e', 35, 31.5, 6, 4.5]],
      biceps: [['e', 13.5, 39, 3.2, 6.5], ['e', 46.5, 39, 3.2, 6.5]], antebrazo: [['e', 11.5, 52, 2.6, 6.5], ['e', 48.5, 52, 2.6, 6.5]],
      core: [['r', 25.5, 38, 9, 17, 3]], oblicuos: [['e', 23, 47, 1.8, 6], ['e', 37, 47, 1.8, 6]],
      cuadriceps: [['e', 25, 72, 4.8, 11.5], ['e', 35, 72, 4.8, 11.5]], aductores: [['e', 28.6, 66, 1.6, 6], ['e', 31.4, 66, 1.6, 6]],
      tibial: [['e', 25, 96, 2.8, 8], ['e', 35, 96, 2.8, 8]],
    },
    back: {
      trapecio: [['p', 'M24 22 L30 19 L36 22 L33 32 L27 32 Z']], hombros: [['e', 17, 27, 5, 4], ['e', 43, 27, 5, 4]],
      espalda: [['e', 23.5, 39, 5, 9], ['e', 36.5, 39, 5, 9]], triceps: [['e', 13.5, 39, 3.2, 6.5], ['e', 46.5, 39, 3.2, 6.5]],
      antebrazo: [['e', 11.5, 52, 2.6, 6.5], ['e', 48.5, 52, 2.6, 6.5]], lumbar: [['r', 27, 46, 6, 9, 2.5]],
      gluteos: [['e', 25, 61, 5.2, 5.2], ['e', 35, 61, 5.2, 5.2]], femoral: [['e', 25, 76, 4.6, 10], ['e', 35, 76, 4.6, 10]],
      pantorrillas: [['e', 25, 95, 3.6, 8], ['e', 35, 95, 3.6, 8]],
    },
  };
  const NAME = { hombros: 'Hombros', pecho: 'Pecho', biceps: 'Bíceps', triceps: 'Tríceps', antebrazo: 'Antebrazos', core: 'Abdomen', oblicuos: 'Oblicuos', cuadriceps: 'Cuádriceps', aductores: 'Aductores', tibial: 'Tibial', trapecio: 'Trapecio', espalda: 'Espalda', lumbar: 'Lumbar', gluteos: 'Glúteos', femoral: 'Isquiotibiales', pantorrillas: 'Pantorrillas' };
  // [principales, secundarios] por ejercicio
  const M = {};
  const m = (ids, p, s = '') => ids.split(' ').forEach((id) => { M[id] = [p.split(' ').filter(Boolean), s.split(' ').filter(Boolean)]; });
  m('press-banca press-mancuernas press-maquina-pecho flexiones', 'pecho', 'hombros triceps');
  m('press-inclinado-mancuernas press-inclinado-barra press-inclinado-maquina flexiones-inclinadas', 'pecho hombros', 'triceps');
  m('press-declinado', 'pecho', 'triceps');
  m('aperturas pec-deck cruce-poleas cruce-poleas-bajo', 'pecho', 'hombros');
  m('pullover-mancuerna', 'pecho espalda', 'triceps');
  m('fondos', 'triceps pecho', 'hombros');
  m('dominadas dominadas-asistidas jalon-pecho jalon-cerrado', 'espalda', 'biceps hombros');
  m('dominadas-supinas jalon-supino', 'espalda biceps', 'hombros');
  m('remo-barra remo-t remo-mancuerna remo-sentado remo-maquina remo-banco-inclinado remo-pie-mancuernas remo-invertido', 'espalda', 'biceps hombros trapecio');
  m('peso-muerto', 'espalda gluteos femoral', 'lumbar cuadriceps trapecio antebrazo');
  m('pullover-polea', 'espalda', 'triceps');
  m('hiperextensiones', 'lumbar', 'gluteos femoral');
  m('encogimientos', 'trapecio', 'antebrazo');
  m('sentadilla sentadilla-smith sentadilla-hack sentadilla-mancuernas sentadilla-libre', 'cuadriceps gluteos', 'femoral aductores lumbar core');
  m('sentadilla-frontal sentadilla-goblet', 'cuadriceps', 'gluteos core');
  m('sentadilla-sumo', 'gluteos aductores cuadriceps', 'femoral');
  m('sentadilla-pared', 'cuadriceps', 'gluteos');
  m('prensa', 'cuadriceps gluteos', 'femoral aductores');
  m('zancadas zancadas-caminando zancadas-atras bulgara step-up', 'cuadriceps gluteos', 'femoral aductores');
  m('extension-cuadriceps', 'cuadriceps');
  m('curl-femoral curl-femoral-sentado', 'femoral', 'pantorrillas');
  m('pantorrillas pantorrillas-sentado', 'pantorrillas');
  m('salto-cajon', 'cuadriceps gluteos', 'pantorrillas femoral');
  m('aduccion', 'aductores');
  m('peso-muerto-rumano peso-muerto-rumano-mancuernas buenos-dias', 'femoral gluteos', 'lumbar');
  m('peso-muerto-sumo', 'gluteos aductores femoral', 'cuadriceps lumbar espalda');
  m('hip-thrust hip-thrust-maquina puente-gluteo puente-una-pierna', 'gluteos', 'femoral');
  m('patada-gluteo patada-gluteo-maquina', 'gluteos', 'femoral');
  m('abduccion caminata-banda', 'gluteos');
  m('swing-kettlebell', 'gluteos femoral', 'lumbar core hombros');
  m('press-militar press-hombro-mancuernas press-arnold press-hombro-maquina press-militar-pie-mancuernas pike-pushup press-landmine', 'hombros', 'triceps trapecio');
  m('elevaciones-laterales laterales-polea', 'hombros', 'trapecio');
  m('frontales', 'hombros', 'pecho');
  m('pajaros posterior-maquina face-pull', 'hombros', 'trapecio espalda');
  m('remo-menton', 'hombros trapecio', 'biceps');
  m('curl-barra curl-barra-z curl-mancuernas curl-alterno curl-polea curl-predicador curl-concentrado curl-inclinado', 'biceps', 'antebrazo');
  m('curl-martillo curl-cuerda', 'biceps antebrazo');
  m('extension-triceps-polea extension-cuerda extension-una-mano press-frances frances-mancuernas extension-sobre-cabeza patada-triceps fondos-banco', 'triceps');
  m('press-cerrado flexiones-diamante', 'triceps', 'pecho hombros');
  m('plancha hollow', 'core', 'hombros gluteos');
  m('plancha-lateral', 'oblicuos core', 'hombros gluteos');
  m('crunch crunch-polea rueda-abdominal dead-bug', 'core');
  m('abdominales-bicicleta giros-rusos lenador pallof', 'oblicuos core');
  m('elevacion-piernas elevacion-piernas-suelo', 'core', 'aductores');
  m('escaladores', 'core', 'hombros cuadriceps');
  m('caminadora trote caminata-inclinada', 'cuadriceps pantorrillas', 'gluteos femoral');
  m('bicicleta bici-aire', 'cuadriceps', 'gluteos femoral pantorrillas');
  m('eliptica escaladora', 'cuadriceps gluteos', 'femoral pantorrillas');
  m('remo-ergometro', 'espalda cuadriceps', 'gluteos biceps hombros');
  m('cuerda saltos-tijera', 'pantorrillas', 'hombros cuadriceps');
  m('cuerdas-batalla', 'hombros', 'core antebrazo');
  m('burpees', 'cuadriceps pecho', 'hombros core triceps');
  const GROUP = { pecho: 'pecho', espalda: 'espalda', hombros: 'hombros', biceps: 'biceps', triceps: 'triceps', piernas: 'cuadriceps', gluteos: 'gluteos', core: 'core', cardio: 'cuadriceps' };
  const shape = (s, cls) => s[0] === 'e' ? `<ellipse class="${cls}" cx="${s[1]}" cy="${s[2]}" rx="${s[3]}" ry="${s[4]}"/>` : s[0] === 'r' ? `<rect class="${cls}" x="${s[1]}" y="${s[2]}" width="${s[3]}" height="${s[4]}" rx="${s[5]}"/>` : `<path class="${cls}" d="${s[1]}"/>`;
  function body(side, prim, sec, dx) {
    const base = `<circle class="mm-n" cx="30" cy="10" r="6.5"/><rect class="mm-n" x="27.5" y="15" width="5" height="6" rx="2"/>`;
    const parts = Object.entries(R[side]).map(([k, list]) => list.map((s) => shape(s, prim.includes(k) ? 'mm-p' : sec.includes(k) ? 'mm-s' : 'mm-n')).join('')).join('');
    return `<g transform="translate(${dx} 0)">${base}${parts}<text x="30" y="113" class="mm-l">${side === 'front' ? 'Frente' : 'Espalda'}</text></g>`;
  }
  const get = (id, group) => M[id] || [[GROUP[group] || 'core'], []];
  window.SIGMA_MUS = {
    get, NAME,
    svg: (id, group) => { const [p, s] = get(id, group); return `<svg class="mm" viewBox="0 0 124 118" role="img" aria-label="Músculos que trabaja">${body('front', p, s, 0)}${body('back', p, s, 64)}</svg>`; },
    text: (id, group) => { const [p, s] = get(id, group); return { p: p.map((k) => NAME[k]), s: s.map((k) => NAME[k]) }; },
  };
})();
