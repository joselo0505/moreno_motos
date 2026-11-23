// Utilidades de validación y filtrado de entrada reutilizables para formularios.

/** Elimina todo carácter que no sea dígito (0-9). */
export const soloNumeros = (v: string): string => v.replace(/\D/g, '');

/** Elimina todo lo que no sea letra (incluye tildes, ñ, ü) ni espacio. */
export const soloLetras = (v: string): string => v.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, '');

/** Elimina todo lo que no sea letra, dígito ni espacio. */
export const soloAlfanumerico = (v: string): string => v.replace(/[^a-zA-Z0-9\s]/g, '');

/** Elimina todo lo que no sea letra o dígito (sin espacios). */
export const soloAlfanumericoSinEspacios = (v: string): string => v.replace(/[^a-zA-Z0-9]/g, '');

/** Permite solo dígitos y un único separador decimal (punto). */
export const soloDecimal = (v: string): string => {
  let r = v.replace(/[^0-9.]/g, '');
  const partes = r.split('.');
  if (partes.length > 2) {
    r = `${partes[0]}.${partes.slice(1).join('')}`;
  }
  return r;
};

/** Normaliza una placa: alfanumérico sin espacios, en mayúsculas. */
export const normalizarPlaca = (v: string): string => v.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();

/** Valida un correo electrónico. */
export const emailValido = (v: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/** Valida una placa de moto (3 letras + 2 dígitos + 1 letra o dígito). */
export const placaValida = (v: string): boolean => /^[A-Z]{3}\d{2}[A-Z0-9]$/.test(v);

/** Valida un documento (cédula/NIT): 5 a 10 dígitos. */
export const documentoValido = (v: string): boolean => /^\d{5,10}$/.test(v);

/** Valida un teléfono: 10 dígitos. */
export const telefonoValido = (v: string): boolean => /^\d{10}$/.test(v);
