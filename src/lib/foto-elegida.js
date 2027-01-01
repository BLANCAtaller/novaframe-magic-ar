// Lo que se elige en el inicio pasa a /tu-foto/ en memoria: { file, style, panels }. Nunca se sube ni se guarda.
let chosen = null;

export const leavePhoto = (next) => { chosen = next; };
export const peekPhoto = () => chosen;
