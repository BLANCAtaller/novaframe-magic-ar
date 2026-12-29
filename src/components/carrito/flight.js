/** Aviso de un solo uso entre el botón que agrega y el panel: desde dónde vuela la pieza. */
let pending = null;

export const setFlight = (flight) => { pending = flight; };

export function takeFlight() {
  const flight = pending;
  pending = null;
  return flight;
}
