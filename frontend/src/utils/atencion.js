/**
 * Determina si una propiedad requiere atención.
 * Devuelve true si se cumple cualquiera de estas condiciones:
 * - propiedad.alerta.color (en minúsculas) es 'rojo', 'amarillo' o 'naranja'
 * - propiedad.alerta.urgente es verdadero
 * - propiedad.meses_atraso es un número mayor que 0
 * En cualquier otro caso devuelve false (incluye null, undefined, sin alerta, meses_atraso null/0/negativo).
 */
export function requiereAtencion(propiedad) {
  if (!propiedad) return false;
  
  const color = propiedad.alerta?.color?.toLowerCase();
  const esColorAtencion = color === 'rojo' || color === 'amarillo' || color === 'naranja';
  const esUrgente = propiedad.alerta?.urgente === true;
  const tieneAtraso = typeof propiedad.meses_atraso === 'number' && propiedad.meses_atraso > 0;
  
  return esColorAtencion || esUrgente || tieneAtraso;
}