
export const precioCLP = valor => Number(valor).toLocaleString('es-CL', { style: 'currency', currency: 'CLP' });
export const fechaCL = valor => new Date(valor).toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short' });
