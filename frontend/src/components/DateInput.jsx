import React, { useState, useEffect, useRef } from 'react';
import { Calendar } from 'lucide-react';
import { isoToDisplay, displayToIso, maskDateInput } from '../utils/formatters';

/**
 * Campo de fecha controlado con formato dd/mm/aaaa, independiente del idioma del navegador.
 * - `value` y el valor emitido por `onChange` están en ISO (YYYY-MM-DD) o son '' si están incompletos o son inválidos.
 * - El botón de calendario abre el selector nativo de un <input type="date"> oculto.
 * - `variant` define el estilo del input: 'new' (por defecto, estilo de Nueva propiedad) o 'edit' (estilo de Editar Propiedad).
 */
export default function DateInput({ name, value, onChange, required, variant = 'new' }) {
  const [displayValue, setDisplayValue] = useState(() => isoToDisplay(value));
  const pickerRef = useRef(null);
  const textRef = useRef(null);

  // Sincroniza el texto cuando `value` cambia desde fuera (p. ej. al cargar la propiedad a editar
  // o al resetear el formulario), sin pisar lo que el usuario está escribiendo.
  useEffect(() => {
    setDisplayValue((current) =>
      (displayToIso(current) || '') === (value || '') ? current : isoToDisplay(value)
    );
  }, [value]);

  const emit = (iso) => onChange({ target: { name, value: iso } });

  const handleChange = (e) => {
    const masked = maskDateInput(e.target.value);
    setDisplayValue(masked);
    emit(displayToIso(masked) || '');
  };

  const handlePickerChange = (e) => {
    const iso = e.target.value; // YYYY-MM-DD
    if (!iso) return;
    setDisplayValue(isoToDisplay(iso));
    emit(iso);
  };

  const handleOpenDatePicker = () => {
    const picker = pickerRef.current;
    try {
      if (picker && typeof picker.showPicker === 'function') {
        picker.showPicker();
        return;
      }
    } catch {
      // showPicker puede fallar en navegadores antiguos: se usa el campo de texto.
    }
    textRef.current?.focus();
  };

  const isInvalidDate = displayValue.length === 10 && !displayToIso(displayValue);

  const clasesBase = {
    new: 'w-full pl-3.5 pr-11 py-3 rounded-2xl bg-slate-50 border focus:bg-white focus:ring-4 transition-all font-bold text-slate-800 text-sm outline-none',
    edit: 'w-full pl-4 pr-11 py-3 rounded-2xl border focus:ring-4 transition-all text-sm font-semibold text-slate-900 outline-none',
  };

  const clasesEstado = {
    new: isInvalidDate
      ? 'border-red-500 focus:border-red-600 focus:ring-red-100'
      : 'border-slate-300 focus:border-blue-600 focus:ring-blue-100',
    edit: isInvalidDate
      ? 'border-red-500 focus:border-red-600 focus:ring-red-100'
      : 'border-slate-200 focus:border-blue-500 focus:ring-blue-50',
  };

  return (
    <div>
      <div className="relative">
        <input
          ref={textRef}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          name={name}
          value={displayValue}
          onChange={handleChange}
          placeholder="dd/mm/aaaa"
          maxLength={10}
          required={required}
          aria-invalid={isInvalidDate}
          className={`${clasesBase[variant]} ${clasesEstado[variant]}`}
        />

        <button
          type="button"
          onClick={handleOpenDatePicker}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 transition-colors"
          aria-label="Abrir calendario"
          title="Abrir calendario"
        >
          <Calendar className="w-4 h-4" />
        </button>

        {/* Selector nativo oculto: solo se usa su calendario emergente */}
        <input
          ref={pickerRef}
          type="date"
          tabIndex={-1}
          aria-hidden="true"
          value={value || ''}
          onChange={handlePickerChange}
          className="absolute right-2 bottom-0 w-px h-px opacity-0 pointer-events-none"
        />
      </div>

      {isInvalidDate && (
        <p className="mt-1 text-[11px] font-semibold text-red-600">Fecha inválida</p>
      )}
    </div>
  );
}
