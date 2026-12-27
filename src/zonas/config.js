// Todas las cifras de QuintoWar. El motor (reglas.js), el libro y los avisos las leen de aquí: para reequilibrar basta con tocar este archivo y volver a simular.
export const CIFRAS = {
  // Mapa y tropas
  aforo: 3, // tropas de un equipo en una zona; en la base caben todas
  // Combate
  bonoDefensa: 0, // lo que suma quien defiende una zona que ya era suya. El dado del barrio lo sustituye (Miguel, 24-dic)
  dadosBarrio: 1, // dados que tira el barrio por el dueño, haya gente o no. Con 0, una zona vacía se toma sin combate
  topeApoyo: Infinity, // apoyos que puede recibir un equipo en una zona
  apoyoBase: true, // se puede apoyar desde la base
  porBatalla: 1, // recursos que se pueden poner en una zona
  penaExprimir: 1, // lo que pierde el dado de quien exprime si le atacan
  // Recursos
  tope: 4, // de cada uno
  salida: 0, // con cuántos de cada empieza el equipo (Miguel, 25-dic: sin nada, para que exprimir pese más)
  exprimir: 2, // por cuánto se multiplica lo que da la zona
  // Puntos
  puntosExprimir: 1, // al exprimir una zona sin que la ataquen, cuántas veces más dan sus puntos. 0, solo recursos
  puntoDistrito: 2, // extra por turno al tener las zonas de un distrito
  puntoRobo: 0, // al quitarle una zona al rival
  remontada: 20, // el equipo que va estos puntos por detrás tira un dado más cuando ataca. 0, nunca
  // Pícaro: uno por equipo, y el rival solo lo ve el turno que ataca o apoya
  picaro: true,
  turnosPicaro: 2, // batallas que dura cada uno
  descansoPicaro: true, // tras dejarse ver pasa un turno escondido
  penaPicaro: 0, // lo que pierde su dado
  // Ritmo (hora de Madrid). El ensayo no lleva reloj
  empieza: '2026-12-28', acaba: '2027-01-04', // primer y último día. Propuestos: para mover el final basta con cambiar «acaba»
  horas: [16, 17, 18, 19, 20, 21], // cuándo se resuelve cada turno (Miguel, 25-dic: 5 o 6 al día, de 15 a 21)
}
// Cuántos turnos dura la partida entera
export const turnosEnTotal = (F = CIFRAS) => (Math.round((Date.parse(F.acaba) - Date.parse(F.empieza)) / 864e5) + 1) * F.horas.length
