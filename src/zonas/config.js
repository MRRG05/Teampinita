// Todas las cifras de QuintoWar. El motor (reglas.js), el libro y los avisos las leen de aquí: para reequilibrar basta con tocar este archivo y volver a simular.
export const CIFRAS = {
  // Mapa y tropas
  aforo: 3, // tropas de un equipo en una zona; en la base caben todas
  // Combate
  bonoDefensa: 0, // lo que suma quien defiende una zona que ya era suya. El dado del barrio lo sustituye (Miguel, 24-dic)
  dadosBarrio: 1, // dados que tira el barrio por el dueño, haya gente o no. Con 0, una zona vacía se toma sin combate
  topeApoyo: Infinity, // apoyos que puede recibir un equipo en una zona
  apoyoBase: true, // se puede apoyar desde la base
  penaExprimir: 1, // lo que pierde el dado de quien exprime si le atacan
  // Recursos
  tope: 4, // de cada uno
  salida: 1, // con cuántos de cada empieza el equipo
  exprimir: 2, // por cuánto se multiplica lo que da la zona
  // Puntos
  puntoDistrito: 2, // extra por turno al tener las zonas de un distrito
  puntoRobo: 1, // al quitarle una zona al rival
  // Personas
  recargaAs: 8, // turnos hasta volver a tener el as
  ideas: 3, // sugerencias por sargento
  // Ritmo (hora de Madrid). El ensayo no lleva reloj
  abre: 15, cierra: 22, minutosTurno: 120, minutosRelevo: 30, turnosDia1: 8, turnosDia: 5, votosRelevo: 2,
}
