import React, { useState } from 'react';
import { seleccionarCarpeta } from '../services/api';

const DEFAULT_INPUT_CLASS =
  'w-full px-4 py-3 rounded-xl bg-white border border-slate-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-100 transition-all font-mono text-sm text-slate-800 placeholder:text-slate-400 outline-none';

/**
 * Campo de ruta de carpeta, editable a mano, con un botón "Examinar…" que pide al backend
 * abrir el diálogo nativo de Windows para elegir la carpeta (POST /api/seleccionar-carpeta).
 * - `inputClassName` reemplaza por completo las clases por defecto del input.
 * - `icon` (opcional) se dibuja a la izquierda dentro del input; en ese caso el input necesita padding izquierdo.
 */
export default function FolderPicker({
  name,
  value,
  onChange,
  placeholder,
  inputClassName,
  icon = null,
  onError,
}) {
  const [isOpening, setIsOpening] = useState(false);

  const handleBrowseClick = async () => {
    setIsOpening(true);
    try {
      const ruta = await seleccionarCarpeta(value || '');
      if (ruta) {
        onChange({ target: { name, value: ruta } });
      }
      // ruta null/vacía: el usuario canceló, no se cambia nada.
    } catch (err) {
      onError?.(err.message);
    } finally {
      setIsOpening(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-stretch gap-2">
        <div className="relative flex-1 min-w-0">
          {icon}
          <input
            type="text"
            name={name}
            value={value || ''}
            onChange={onChange}
            placeholder={placeholder}
            className={inputClassName || DEFAULT_INPUT_CLASS}
          />
        </div>
        <button
          type="button"
          onClick={handleBrowseClick}
          disabled={isOpening}
          className="shrink-0 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-all inline-flex items-center gap-1.5 disabled:opacity-60 disabled:cursor-wait"
          title="Elegir la carpeta con el explorador de Windows"
        >
          <span aria-hidden="true">📂</span>
          <span>{isOpening ? 'Abriendo…' : 'Examinar…'}</span>
        </button>
      </div>
      <p className="text-[11px] text-slate-500">
        La ventana de selección puede abrirse detrás del navegador.
      </p>
    </div>
  );
}
