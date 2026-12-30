/* Datos inventados. El día 0 es hoy, miércoles 30 de diciembre de 2026, a las 16:20. */
const D = (() => {
  let s = 9; const az = () => (s = s * 16807 % 2147483647) / 2147483647, ruido = a => (az() * 2 - 1) * a;
  const fecha = d => new Date(2026, 11, 30 + d), semana = d => fecha(d).getDay(), padel = d => [0, 3].includes(semana(d));
  const AHORA = 16 + 20 / 60, N = 30, dias = Array.from({ length: N }, (_, i) => i - N + 1);
  const gasto = [22, 41, 9, 18, 66, 38, 12, 30, 14, 8, 47, 71, 25, 10, 33, 19, 6, 52, 60, 15, 42, 28, 36, 19, 27, 95, 43, 18, 17, 17.2];
  const sueno = dias.map(d => { const finde = [0, 6].includes(semana(d)), a = .7 + (finde ? .8 : 0) + ruido(.35), dur = 6.5 + (padel(d - 1) ? .65 : 0) + (finde ? .35 : 0) + ruido(.4); return d ? { a, b: a + dur } : { a: 50 / 60, b: 7.55 }; });
  const pasos = dias.map(d => d ? Math.round(7600 + (padel(d) ? 4300 : 0) + ([0, 6].includes(semana(d)) ? 900 : 0) + ruido(1500)) : 6720);
  const horasHoy = [0, 0, 0, 0, 0, 0, 0, 120, 1480, 640, 210, 520, 160, 430, 1890, 760, 510, 0, 0, 0, 0, 0, 0, 0];
  const reparto = [0, 0, 0, 0, 0, 0, 0, 2, 16, 8, 3, 6, 3, 7, 15, 8, 5, 6, 9, 5, 4, 2, 1, 0];
  const repPadel = [0, 0, 0, 0, 0, 0, 0, 1, 10, 5, 2, 4, 2, 4, 11, 5, 3, 3, 4, 17, 22, 5, 2, 0];
  const cielo = {
    '-1': { t: [4, 3, 3, 2, 2, 2, 3, 3, 5, 7, 9, 11, 12, 13, 14, 14, 13, 11, 9, 8, 7, 6, 6, 5], n: h => .1, r: {} },
    0: { t: [5, 5, 4, 4, 4, 4, 4, 5, 6, 7, 9, 10, 11, 12, 12, 12, 12, 11, 10, 9, 9, 8, 8, 7], n: h => h < 14 ? .15 : h < 17 ? .15 + (h - 14) * .22 : h < 22 ? .9 : .5, r: { 17: .6, 18: 1.4, 19: 1.8, 20: 1.2, 21: .5 } },
    1: { t: [7, 7, 6, 6, 6, 6, 6, 6, 7, 8, 9, 10, 11, 11, 11, 11, 10, 9, 8, 8, 7, 7, 6, 6], n: h => .55, r: {} } };
  const tiempo = [[-2, 'cloud', 5, 12], [-1, 'sun', 2, 14], [0, 'cloud-rain', 4, 12], [1, 'cloud', 6, 11], [2, 'sun', 1, 12], [3, 'cloud-rain', 5, 10], [4, 'sun', 2, 13]];
  const agenda = [{ d: -2, a: 10, b: 11, t: 'Reunión de equipo' }, { d: -1, a: 14, b: 15.5, t: 'Comida con Eva' }, { d: 0, a: 12, b: 13.5, t: 'Revisión de datos' }, { d: 0, a: 19.5, b: 21, t: 'Pádel' }, { d: 1, a: 20.5, b: 23, t: 'Cena con Ana' }, { d: 2, t: 'Año Nuevo', nota: 'Festivo' }, { d: 4, t: 'Cumpleaños de Luis', nota: 'Todo el día' }];
  const pagos = [{ d: -1, h: 13.5, t: 'Supermercado', v: 14.6 }, { d: -1, h: 18.67, t: 'Cafetería', v: 2.4 }, { d: 0, h: 8.33, t: 'Café', v: 1.5 }, { d: 0, h: 11.08, t: 'Café', v: 2.9 }, { d: 0, h: 14.17, t: 'Menú del día', v: 12.8 }];
  const fijos = [[3, 'Alquiler', 640], [4, 'Gimnasio', 29.9], [6, 'Teléfono', 20], [13, 'Luz', 52.6]];
  const categorias = [['Comer fuera', 312, 268], ['Supermercado', 254, 260], ['Compras', 186, 90], ['Transporte', 78, 82], ['Ocio', 69, 74], ['Salud', 39, 38]];
  const gente = [['Marta', 47], ['Eva', 1], ['Luis', 19], ['Ana', 12], ['Pablo', 26]];
  const anio = Array.from({ length: 365 }, (_, i) => { const d = i - 363, k = d + N - 1, f = [0, 6].includes(semana(d)); return k >= 0 && k < N ? { sueno: sueno[k].b - sueno[k].a, pasos: pasos[k], gasto: gasto[k], planes: agenda.filter(e => e.d === d).length || Math.floor(az() * 3) } : d > 0 ? null : { sueno: 6.4 + (padel(d - 1) ? .6 : 0) + (f ? .5 : 0) + ruido(1) - (az() < .03 ? 2 : 0), pasos: Math.round(6900 + (padel(d) ? 4200 : 0) + ruido(3400) + (az() < .04 ? 9000 : 0)), gasto: Math.round((f ? 46 : 24) * (.3 + az() * 1.4) + (az() < .04 ? 70 : 0)), planes: Math.floor(az() * (f ? 4 : 3)) }; });
  return { AHORA, N, dias, fecha, semana, padel, gasto, sueno, pasos, horasHoy, reparto, repPadel, cielo, tiempo, agenda, pagos, fijos, categorias, gente, anio, saldo: 2089, sale: 8.63, pone: 17.95 };
})();
