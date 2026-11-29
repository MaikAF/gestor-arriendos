/**
 * Validaciones para el contacto del arrendatario.
 * Devuelve null si todo es válido, o el mensaje de error exacto que devuelve el backend.
 */

const RE_TELEFONO = /^[0-9+()\-\s]{6,30}$/;
const RE_EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/**
 * Valida el contacto del arrendatario.
 * @param {Object} params - Objeto con nombre, telefono y email
 * @param {string} params.nombre - Nombre del arrendatario (obligatorio)
 * @param {string} params.telefono - Teléfono del arrendatario (opcional)
 * @param {string} params.email - Email del arrendatario (opcional)
 * @returns {string|null} - null si es válido, o el mensaje de error del backend
 */
export function validarContacto({ nombre, telefono, email }) {
  // Recortar espacios
  nombre = (nombre || "").trim();
  telefono = (telefono || "").trim() || null;
  email = (email || "").trim() || null;

  if (!nombre) {
    return "El nombre del arrendatario es obligatorio.";
  }
  if (nombre.length > 120) {
    return "El nombre del arrendatario no puede superar 120 caracteres.";
  }

  if (telefono !== null && !RE_TELEFONO.test(telefono)) {
    return "El teléfono del arrendatario no es válido.";
  }

  if (email !== null && (email.length > 254 || !RE_EMAIL.test(email))) {
    return "El correo del arrendatario no es válido.";
  }

  return null;
}

/**
 * Valida el día de pago mensual.
 * @param {string|number|null|undefined} valor - El día de pago (1-31)
 * @returns {string|null} - null si es válido, o el mensaje de error del backend
 */
export function validarDiaPago(valor) {
  const valorString = String(valor ?? '').trim();
  
  if (valorString === '') {
    return "El día de pago es obligatorio.";
  }
  
  if (!/^\d{1,2}$/.test(valorString)) {
    return "El día de pago debe ser un número entre 1 y 31.";
  }
  
  const dia = parseInt(valorString, 10);
  if (dia < 1 || dia > 31) {
    return "El día de pago debe ser un número entre 1 y 31.";
  }
  
  return null;
}


/**
 * Valida el número de meses de atraso.
 * @param {string|number|null|undefined} valor - Los meses de atraso (-12 a 120)
 * @returns {string|null} - null si es válido, o el mensaje de error del backend
 */
export function validarMesesAtraso(valor) {
  const valorString = String(valor ?? '').trim();
  
  if (valorString === '') {
    return "Los meses de atraso son obligatorios.";
  }
  
  // Rechaza signo +, dígitos no ASCII, decimales, etc.
  if (!/^-?[0-9]{1,3}$/.test(valorString)) {
    return "Los meses de atraso deben ser un número entero entre -12 y 120.";
  }
  
  const meses = parseInt(valorString, 10);
  if (meses < -12 || meses > 120) {
    return "Los meses de atraso deben ser un número entero entre -12 y 120.";
  }
  
  return null;
}