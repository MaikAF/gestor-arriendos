import React, { useState } from 'react';
import {
  FileSpreadsheet,
  ExternalLink,
  Plus,
  RefreshCw,
  FolderOpen,
  Calendar,
  Layers,
  Trash2,
  AlertCircle,
  FileText,
  Clock,
  HardDrive
} from 'lucide-react';

export default function SpreadsheetPreview({
  spreadsheet,
  isLoading,
  onOpenModal,
  onOpenNative,
  onUnlink,
  onSelectSheet,
  isOpening,
}) {
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  // ESTADO: CARGANDO
  if (isLoading) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm flex items-center justify-center gap-3 text-slate-400">
        <RefreshCw className="w-5 h-5 animate-spin text-emerald-600" />
        <span className="text-sm font-bold text-slate-600">Cargando hoja de cálculo...</span>
      </div>
    );
  }

  // ESTADO: NO CONFIGURADO
  if (!spreadsheet || !spreadsheet.configurado) {
    return (
      <div className="bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-slate-50 border-2 border-dashed border-emerald-300/80 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm hover:border-emerald-400 transition-colors">
        <div className="flex items-center gap-5 text-center sm:text-left">
          <div className="w-16 h-16 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-lg shadow-emerald-600/20 ring-4 ring-emerald-50">
            <FileSpreadsheet className="w-8 h-8 stroke-[1.8]" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <h2 className="text-lg font-black text-slate-900">
                Planilla de Control y Finanzas
              </h2>
              <span className="bg-emerald-100 text-emerald-800 text-xs font-black px-2 py-0.5 rounded-full uppercase">
                Excel / CSV
              </span>
            </div>
            <p className="text-slate-600 text-sm max-w-xl">
              Vincula tu hoja de cálculo local (por ruta en tu PC o subiendo el archivo) para visualizar un resumen en vivo y abrirla directamente en Excel con un solo clic.
            </p>
          </div>
        </div>

        <button
          onClick={onOpenModal}
          className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-black text-sm rounded-2xl shadow-lg shadow-emerald-600/25 transition-all inline-flex items-center gap-2 shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Vincular Hoja de Cálculo</span>
        </button>
      </div>
    );
  }

  // ESTADO: CONFIGURADO CON ERROR
  if (spreadsheet.error) {
    return (
      <div className="bg-white rounded-3xl border-2 border-amber-300 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-black text-slate-900 text-base">{spreadsheet.nombre || 'Archivo de Hoja de Cálculo'}</h3>
              <p className="text-xs font-semibold text-amber-700">{spreadsheet.error}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenModal}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow transition-colors"
            >
              Cambiar Ruta
            </button>
            <button
              onClick={onUnlink}
              className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold rounded-xl transition-colors"
            >
              Desvincular
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ESTADO: CONFIGURADO Y CON DATOS
  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden transition-all duration-200">
      
      {/* BARRA SUPERIOR DE LA PLANILLA */}
      <div className="p-5 sm:p-6 bg-gradient-to-r from-emerald-50/60 via-slate-50 to-white border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        
        {/* Identificación del archivo */}
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-600/20">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-black text-slate-900 tracking-tight">
                {spreadsheet.nombre}
              </h2>
              <span className="bg-emerald-100 text-emerald-800 text-xs font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                Vinculado
              </span>
            </div>

            {/* Metadatos: tamaño, modificación, ruta */}
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 font-medium">
              {spreadsheet.tamano && (
                <span className="flex items-center gap-1">
                  <HardDrive className="w-3.5 h-3.5 text-slate-400" />
                  {spreadsheet.tamano}
                </span>
              )}
              {spreadsheet.ultima_modificacion && (
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  Modificado: {spreadsheet.ultima_modificacion}
                </span>
              )}
              {spreadsheet.ruta && (
                <span className="text-slate-400 truncate max-w-xs sm:max-w-md hidden md:inline" title={spreadsheet.ruta}>
                  • {spreadsheet.ruta}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Acciones principales: Selector de Hojas y Botón de Abrir */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          
          {/* Selector de Pestañas (si el libro tiene más de 1 hoja) */}
          {spreadsheet.hojas && spreadsheet.hojas.length > 1 && (
            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold text-slate-700">
              <Layers className="w-3.5 h-3.5 text-slate-500 ml-1.5" />
              <select
                value={spreadsheet.hoja_activa || spreadsheet.hojas[0]}
                onChange={(e) => onSelectSheet(e.target.value)}
                className="bg-transparent border-none text-xs font-bold text-slate-800 focus:outline-none pr-2 cursor-pointer"
              >
                {spreadsheet.hojas.map((h) => (
                  <option key={h} value={h}>
                    Hoja: {h}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Botón Principal: Abrir en Local (Excel) */}
          <button
            onClick={onOpenNative}
            disabled={isOpening}
            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-md shadow-emerald-600/20 hover:shadow-lg transition-all duration-150 cursor-pointer disabled:opacity-60"
            title="Abrir en Excel / Programa predeterminado de Windows"
          >
            {isOpening ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <ExternalLink className="w-4 h-4 stroke-[2.5]" />
            )}
            <span>Abrir en PC</span>
          </button>

          {/* Botón Cambiar / Re-vincular */}
          <button
            onClick={onOpenModal}
            className="p-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors shadow-sm text-xs font-bold"
            title="Cambiar hoja o ruta"
          >
            Cambiar
          </button>

          {/* Botón Desvincular */}
          {isConfirmingDelete ? (
            <div className="flex items-center gap-1 bg-red-50 p-1 rounded-xl border border-red-200">
              <button
                onClick={onUnlink}
                className="px-2.5 py-1 bg-red-600 text-white rounded-lg text-xs font-bold hover:bg-red-700 transition-colors"
              >
                Confirmar
              </button>
              <button
                onClick={() => setIsConfirmingDelete(false)}
                className="px-2 py-1 text-slate-600 text-xs font-semibold hover:text-slate-900"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              onClick={() => setIsConfirmingDelete(true)}
              className="p-2.5 rounded-xl border border-slate-200 bg-white text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors shadow-sm"
              title="Desvincular hoja de cálculo"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}

        </div>

      </div>

      {/* TABLA DE VISTA PREVIA */}
      <div className="relative overflow-x-auto max-h-72">
        {spreadsheet.encabezados && spreadsheet.encabezados.length > 0 ? (
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-100/90 sticky top-0 z-10 text-slate-700 font-extrabold uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4 w-12 text-slate-400 font-mono text-center">#</th>
                {spreadsheet.encabezados.map((col, idx) => (
                  <th key={idx} className="py-2.5 px-4 truncate max-w-[200px]" title={col}>
                    {col || `Columna ${idx + 1}`}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700 font-medium font-sans">
              {spreadsheet.filas && spreadsheet.filas.length > 0 ? (
                spreadsheet.filas.map((fila, fIdx) => (
                  <tr
                    key={fIdx}
                    onClick={onOpenNative}
                    className="hover:bg-emerald-50/40 transition-colors cursor-pointer group"
                    title="Haz clic para abrir el archivo completo en Excel"
                  >
                    <td className="py-2.5 px-4 text-center font-mono text-slate-400 group-hover:text-emerald-700 font-bold bg-slate-50/50">
                      {fIdx + 1}
                    </td>
                    {fila.map((celda, cIdx) => (
                      <td key={cIdx} className="py-2.5 px-4 truncate max-w-[220px]" title={celda}>
                        {celda !== null && celda !== undefined && celda !== '' ? celda : (
                          <span className="text-slate-300 italic">-</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={spreadsheet.encabezados.length + 1}
                    className="py-8 text-center text-slate-400 font-semibold"
                  >
                    Esta hoja no contiene filas con datos.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        ) : (
          <div className="p-8 text-center text-slate-400 text-xs">
            No se detectaron columnas con encabezados en la hoja seleccionada.
          </div>
        )}
      </div>

      {/* PIE DE VISTA PREVIA */}
      <div className="bg-slate-50 px-6 py-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-medium">
        <span>
          Mostrando las primeras <strong className="text-slate-800">{spreadsheet.filas?.length || 0}</strong> filas
          {spreadsheet.total_filas ? ` de aprox. ${spreadsheet.total_filas} registros` : ''}.
        </span>
        <button
          onClick={onOpenNative}
          className="text-emerald-700 hover:text-emerald-800 font-extrabold flex items-center gap-1 hover:underline cursor-pointer"
        >
          <span>Abrir archivo completo en Excel</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </button>
      </div>

    </div>
  );
}
