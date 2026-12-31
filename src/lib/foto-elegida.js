// La foto que se elige en el inicio pasa a /tu-foto/ en memoria: nunca se sube ni se guarda.
let file = null;

export const leaveFile = (next) => { file = next; };
export const peekFile = () => file;
