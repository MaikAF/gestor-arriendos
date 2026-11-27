import React from 'react';
import { Building2, Plus, AlertTriangle, Layers, Calendar, RefreshCw } from 'lucide-react';

export default function Header({
  activeFilter,
  setActiveFilter,
  totalCount,
  attentionCount,
  onOpenNewPropertyModal,
  onRefresh,
  isRefreshing,
}) {
  const currentDate = new Intl.DateTimeFormat('es-CL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date());

  // Capitalizar primera letra de la fecha
  const formattedDate = currentDate.charAt(0).toUpperCase() + currentDate.slice(1);

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm backdrop-blur-md bg-white/95">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between py-4 sm:py-5 gap-4">
          
          {/* Logo y Título */}
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/20 ring-4 ring-blue-50">
              <Building2 className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                  Gestor Inmobiliario
                </h1>
                <span className="bg-blue-100 text-blue-800 text-xs font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                  Kiosco
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mt-0.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>{formattedDate}</span>
              </div>
            </div>
          </div>

          {/* Acciones principales: Pestañas de Filtro y Botón Nueva Propiedad */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Pestañas de Filtro */}
            <div className="bg-slate-100 p-1.5 rounded-2xl flex items-center border border-slate-200/80 shadow-inner">
              <button
                onClick={() => setActiveFilter('all')}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all duration-150 ${
                  activeFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-md ring-1 ring-black/5'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>Ver Todas</span>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-extrabold ${
                    activeFilter === 'all'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {totalCount}
                </span>
              </button>

              <button
                onClick={() => setActiveFilter('attention')}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all duration-150 relative ${
                  activeFilter === 'attention'
                    ? 'bg-amber-500 text-white shadow-md shadow-amber-500/25 ring-1 ring-amber-600/30'
                    : 'text-slate-600 hover:text-amber-700 hover:bg-amber-50/70'
                }`}
              >
                <AlertTriangle className={`w-4 h-4 ${activeFilter === 'attention' ? 'text-white' : 'text-amber-500'}`} />
                <span>⚠️ Requieren Atención</span>
                {attentionCount > 0 && (
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-black ${
                      activeFilter === 'attention'
                        ? 'bg-white text-amber-600'
                        : 'bg-red-500 text-white animate-pulse'
                    }`}
                  >
                    {attentionCount}
                  </span>
                )}
              </button>
            </div>

            {/* Botón Refrescar */}
            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              title="Refrescar listado"
              className="p-3 rounded-2xl border border-slate-200 bg-white text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-colors shadow-sm disabled:opacity-50"
            >
              <RefreshCw className={`w-5 h-5 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
            </button>

            {/* Botón Destacado Nueva Propiedad */}
            <button
              onClick={onOpenNewPropertyModal}
              className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-sm tracking-wide shadow-lg shadow-blue-600/25 hover:shadow-xl hover:shadow-blue-600/35 active:scale-95 transition-all duration-150 ring-4 ring-blue-500/10 cursor-pointer"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
              <span>➕ Nueva Propiedad</span>
            </button>
          </div>

        </div>
      </div>
    </header>
  );
}
