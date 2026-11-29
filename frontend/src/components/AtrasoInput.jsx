import React from 'react';
import { validarMesesAtraso } from '../utils/validaciones';

const ATRASO_MIN = -12;
const ATRASO_MAX = 120;

/**
 * Etiqueta en vivo del estado de pago según los meses de atraso.
 * Devuelve null si el valor está vacío o es inválido.
 */
function etiquetaEstado(valor) {
  if (validarMesesAtraso(valor)) return null;
  const n = parseInt(String(valor).trim(), 10);
  if (n === 0) return { texto: '🟢 Al día', clase: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
  if (n > 0) {
    return {
      texto: `🔴 ${n} ${n === 1 ? 'mes' : 'meses'} de atraso`,
      clase: 'text-red-700 bg-red-50 border-red-200',
    };
  }
  const a = Math.abs(n);
  return {
    texto: `🔵 ${a} ${a === 1 ? 'mes pagado' : 'meses pagados'} por adelantado`,
    clase: 'text-blue-700 bg-blue-50 border-blue-200',
  };
}

/**
 * Campo "Estado de pago": meses de atraso con botones − / +, atajo "Está al día" y etiqueta en vivo.
 * Controlado: `value` es un string ('' permitido) y `onChange(nuevoString)`.
 * `size`: 'md' (crear) o 'sm' (editar).
 */
export default function AtrasoInput({ value, onChange, size = 'md' }) {
  const valor = value ?? '';
  const sm = size === 'sm';
  const etiqueta = etiquetaEstado(valor);
  const error = valor !== '' && valor !== '-' ? validarMesesAtraso(valor) : null;

  const ajustar = (delta) => {
    const actual = parseInt(String(valor).trim(), 10);
    const base = Number.isNaN(actual) ? 0 : actual;
    onChange(String(Math.min(ATRASO_MAX, Math.max(ATRASO_MIN, base + delta))));
  };

  const handleInput = (e) => {
    const v = e.target.value;
    // Solo un signo negativo opcional y hasta 3 dígitos ASCII
    if (/^-?[0-9]{0,3}$/.test(v)) onChange(v);
  };

  const label = sm
    ? 'block text-xs font-bold text-slate-700 mb-1'
    : 'block text-xs font-black uppercase tracking-wider text-slate-600 mb-2';
  const input = sm
    ? 'w-20 text-center px-2 py-2.5 rounded-2xl border border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-50 text-xs font-semibold text-slate-900 outline-none transition-all'
    : 'w-24 text-center px-3 py-3 rounded-2xl border border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-50 text-sm font-bold text-slate-900 outline-none transition-all';
  const boton = `${sm ? 'w-9 h-9 text-base' : 'w-11 h-11 text-lg'} flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 font-black hover:bg-slate-100 active:scale-95 transition-all cursor-pointer`;
  const botonAlDia = `${sm ? 'px-3 py-2 text-[11px]' : 'px-4 py-2.5 text-xs'} rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 font-bold hover:bg-emerald-100 transition-colors cursor-pointer`;

  return (
    <div>
      <label className={label}>
        Estado de pago (meses de atraso) <span className="text-red-500">*</span>
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => ajustar(-1)} className={boton} aria-label="Restar 1 mes" title="Restar 1 mes">−</button>
        <input
          type="text"
          inputMode="numeric"
          name="meses_atraso"
          value={valor}
          onChange={handleInput}
          placeholder="0"
          aria-label="Meses de atraso"
          className={input}
        />
        <button type="button" onClick={() => ajustar(1)} className={boton} aria-label="Sumar 1 mes" title="Sumar 1 mes">+</button>
        <button type="button" onClick={() => onChange('0')} className={botonAlDia}>
          Está al día
        </button>
      </div>

      {etiqueta && (
        <span className={`inline-block mt-2 px-2.5 py-1 rounded-lg border text-xs font-bold ${etiqueta.clase}`}>
          {etiqueta.texto}
        </span>
      )}
      {error && <p className="text-xs text-red-600 font-medium mt-1">{error}</p>}

      <p className={`${sm ? 'text-[11px] mt-1' : 'text-xs mt-1.5'} text-slate-500`}>
        Cuántas rentas vencidas debe hoy. Si pagó por adelantado, usa números negativos.
      </p>
    </div>
  );
}
