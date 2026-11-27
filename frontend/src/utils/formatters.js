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
 * Formatea una fecha YYYY-MM-DD a formato legible en español
 * Ej: "2025-03-15" -> "15 mar 2025" o versión extendida
 */
export function formatDate(dateString, full = false) {
  if (!dateString) return 'Sin fecha';
  
  // Evitar desfasajes horarios de timezone usando split
  const [year, month, day] = dateString.split('-').map(Number);
  if (!year || !month || !day) return dateString;

  const date = new Date(year, month - 1, day);
  
  if (full) {
    return new Intl.DateTimeFormat('es-CL', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(date);
  }

  return new Intl.DateTimeFormat('es-CL', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(date);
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
