/**
 * Formatea un número como monto en pesos / moneda local
 * Ej: 650000 -> "$650.000"
 */
export function formatCurrency(amount) {
  if (amount === undefined || amount === null || isNaN(amount)) {
    return '$0';
  }
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Formatea una fecha ISO YYYY-MM-DD como dd/mm/aaaa.
 * Ej: "2025-03-15" -> "15/03/2025". Vacío -> "Sin fecha"; si no es ISO, devuelve el texto original.
 */
export function formatDate(dateString) {
  if (!dateString) return 'Sin fecha';
  return isoToDisplay(dateString) || dateString;
}

/**
 * Devuelve la configuración visual (colores de borde, fondo de badge, texto, ícono)
 * según el estado del semáforo entregado por el backend o calculado.
 */
export function getAlertStyle(alerta) {
  const color = alerta?.color?.toLowerCase() || 'verde';

  switch (color) {
    case 'rojo':
      return {
        borderColor: 'border-red-500',
        badgeBg: 'bg-red-500',
        badgeText: 'text-white',
        cardBg: 'bg-red-50/20',
        glowColor: 'ring-red-500/30',
        textColor: 'text-red-700',
        iconBg: 'bg-red-100 text-red-600',
        dotColor: 'bg-red-500',
        label: alerta?.motivo || 'Contrato Vencido / Por Vencer',
        level: 'critical',
      };
    case 'amarillo':
      return {
        borderColor: 'border-yellow-400',
        badgeBg: 'bg-yellow-400',
        badgeText: 'text-yellow-950 font-bold',
        cardBg: 'bg-yellow-50/20',
        glowColor: 'ring-yellow-400/30',
        textColor: 'text-yellow-800',
        iconBg: 'bg-yellow-100 text-yellow-700',
        dotColor: 'bg-yellow-400',
        label: alerta?.motivo || 'Vencimiento Próximo (<= 30 días)',
        level: 'warning',
      };
    case 'naranja':
      return {
        borderColor: 'border-orange-500',
        badgeBg: 'bg-orange-500',
        badgeText: 'text-white',
        cardBg: 'bg-orange-50/20',
        glowColor: 'ring-orange-500/30',
        textColor: 'text-orange-700',
        iconBg: 'bg-orange-100 text-orange-600',
        dotColor: 'bg-orange-500',
        label: alerta?.motivo || 'Reajuste IPC Pendiente',
        level: 'alert',
      };
    case 'verde':
    default:
      return {
        borderColor: 'border-emerald-500',
        badgeBg: 'bg-emerald-500',
        badgeText: 'text-white',
        cardBg: 'bg-emerald-50/10',
        glowColor: 'ring-emerald-500/30',
        textColor: 'text-emerald-700',
        iconBg: 'bg-emerald-100 text-emerald-600',
        dotColor: 'bg-emerald-500',
        label: alerta?.motivo || 'Todo al día',
        level: 'ok',
      };
  }
}

/**
 * Convierte una fecha ISO YYYY-MM-DD a formato dd/mm/aaaa
 * Ej: "2025-03-15" -> "15/03/2025"
 * Devuelve '' si viene vacío o es inválido.
 */
export function isoToDisplay(iso) {
  if (!iso) return '';

  // Validar formato ISO YYYY-MM-DD
  const isoMatch = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!isoMatch) return '';

  const year = Number(isoMatch[1]);
  const month = Number(isoMatch[2]);
  const day = Number(isoMatch[3]);

  // Verificar que los valores sean válidos
  if (!year || !month || !day) return '';

  return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
}

/**
 * Convierte una fecha en formato dd/mm/aaaa a ISO YYYY-MM-DD
 * Valida día y mes reales, incluidos los bisiestos.
 * Ej: "15/03/2025" -> "2025-03-15"
 * Devuelve null si no es una fecha dd/mm/aaaa válida.
 */
export function displayToIso(text) {
  if (!text) return null;

  // Parsear dd/mm/aaaa
  const match = text.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

  // Validaciones básicas
  if (!day || !month || !year) return null;
  if (month < 1 || month > 12) return null;
  if (day < 1) return null;

  // Validar día según el mes (incluyendo bisiestos)
  const daysInMonth = [31, isBissextile(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (day > daysInMonth[month - 1]) return null;

  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Helper: verifica si un año es bisiesto
 */
function isBissextile(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Máscara para inputs de fecha: deja solo dígitos (máximo 8)
 * e inserta `/` después del día y del mes mientras se escribe.
 * Ej: "1503" -> "15/03", "15032025" -> "15/03/2025"
 */
export function maskDateInput(text) {
  // Quitar todo lo que no sea dígito
  const digits = text.replace(/\D/g, '');

  // Máximo 8 dígitos (dd/mm/aaaa)
  const truncated = digits.slice(0, 8);

  // Insertar '/' después del día (2 dígitos) y del mes (2 dígitos)
  if (truncated.length <= 2) {
    return truncated;
  } else if (truncated.length <= 4) {
    return `${truncated.slice(0, 2)}/${truncated.slice(2)}`;
  } else {
    // 5-8 dígitos: dd/mm/aaaa
    return `${truncated.slice(0, 2)}/${truncated.slice(2, 4)}/${truncated.slice(4)}`;
  }
}
