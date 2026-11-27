import React, { useState } from 'react';
import {
  X,
  FileSpreadsheet,
  HardDrive,
  Upload,
  AlertCircle,
  Loader2,
  CheckCircle2,
  HelpCircle
} from 'lucide-react';
import { saveHojaCalculo } from '../services/api';

export default function SpreadsheetModal({
  isOpen,
  onClose,
  onSuccess,
  onShowToast,
  currentPath = '',
}) {
  const [mode, setMode] = useState('path'); // 'path' | 'upload'
  const [rutaLocal, setRutaLocal] = useState(currentPath || '');
  const [archivo, setArchivo] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg(null);

    if (mode === 'path') {
      if (!rutaLocal.trim()) {
        setErrorMsg('Por favor ingresa la ruta completa del archivo en tu PC.');
        return;
      }
    } else {
      if (!archivo) {
        setErrorMsg('Por favor selecciona un archivo Excel (.xlsx) o CSV.');
        return;
      }
    }

    try {
      setIsSubmitting(true);
      const formData = new FormData();
      if (mode === 'path') {
        formData.append('ruta_local', rutaLocal.trim());
      } else {
        formData.append('archivo', archivo);
      }

      const res = await saveHojaCalculo(formData);
      onShowToast({
        type: 'success',
        title: 'Hoja de Cálculo Vinculada',
        message: `Se vinculó correctamente "${res.nombre}".`,
      });
      onSuccess(res);
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Error al vincular la hoja de cálculo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div
        className="relative bg-white w-full max-w-xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ENCABEZADO */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white px-6 py-5 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
              <FileSpreadsheet className="w-6 h-6 stroke-[2]" />
            </div>
            <div>
              <h2 className="text-xl font-black tracking-tight">Vincular Hoja de Cálculo</h2>
              <p className="text-xs text-emerald-100 font-medium">Control de Arriendos y Finanzas</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-black/10 hover:bg-black/30 text-white transition-colors"
            title="Cerrar (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* FORMULARIO */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
          
          {/* Selector de Modo */}
          <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
            <button
              type="button"
              onClick={() => { setMode('path'); setErrorMsg(null); }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl font-bold text-xs transition-all ${
                mode === 'path'
                  ? 'bg-white text-emerald-800 shadow-sm ring-1 ring-black/5'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <HardDrive className="w-4 h-4 text-emerald-600" />
              <span>Ruta en tu PC</span>
            </button>
            <button
              type="button"
              onClick={() => { setMode('upload'); setErrorMsg(null); }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl font-bold text-xs transition-all ${
                mode === 'upload'
                  ? 'bg-white text-emerald-800 shadow-sm ring-1 ring-black/5'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Upload className="w-4 h-4 text-emerald-600" />
              <span>Subir Archivo</span>
            </button>
          </div>

          {/* MENSAJE DE ERROR */}
          {errorMsg && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3 text-red-700 text-xs font-semibold">
              <AlertCircle className="w-5 h-5 shrink-0 text-red-500 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* MODO 1: RUTA LOCAL */}
          {mode === 'path' && (
            <div className="space-y-3">
              <label className="block text-xs font-black uppercase tracking-wider text-slate-700">
                Ruta Absoluta del Archivo (.xlsx / .csv)
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={rutaLocal}
                  onChange={(e) => setRutaLocal(e.target.value)}
                  placeholder="Ej: C:\Documentos\Arriendos_2026.xlsx"
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50 text-sm font-mono text-slate-800 outline-none transition-all"
                />
              </div>
              <div className="bg-emerald-50/70 border border-emerald-100 rounded-xl p-3 flex items-start gap-2 text-xs text-emerald-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Recomendado:</strong> Al vincular la ruta directa de tu PC, cualquier cambio que hagas en Excel se reflejará al instante en el Gestor, y podrás abrirlo con un clic.
                </span>
              </div>
            </div>
          )}

          {/* MODO 2: SUBIDA DE ARCHIVO */}
          {mode === 'upload' && (
            <div className="space-y-3">
              <label className="block text-xs font-black uppercase tracking-wider text-slate-700">
                Selecciona archivo Excel (.xlsx) o CSV
              </label>
              <div className="border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-2xl p-6 text-center transition-colors bg-slate-50">
                <input
                  type="file"
                  id="excel-file-upload"
                  accept=".xlsx,.xlsm,.csv"
                  onChange={(e) => setArchivo(e.target.files[0] || null)}
                  className="hidden"
                />
                <label
                  htmlFor="excel-file-upload"
                  className="cursor-pointer flex flex-col items-center justify-center gap-2"
                >
                  <Upload className="w-8 h-8 text-emerald-600" />
                  <span className="text-sm font-bold text-slate-700">
                    {archivo ? archivo.name : 'Haz clic para elegir un archivo'}
                  </span>
                  <span className="text-xs text-slate-400">
                    Formatos admitidos: .xlsx, .xlsm, .csv
                  </span>
                </label>
              </div>
            </div>
          )}

          {/* BOTONES DE ACCIÓN */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black tracking-wide shadow-md shadow-emerald-600/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isSubmitting ? 'Procesando...' : 'Guardar y Vincular'}</span>
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
