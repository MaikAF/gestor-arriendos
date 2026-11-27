import React from 'react';
import { Building, FileText, Folder, Calendar, ArrowRight, ShieldCheck, AlertCircle, AlertTriangle, User } from 'lucide-react';
import { formatCurrency, formatDate, getAlertStyle } from '../utils/formatters';
import { getMediaUrl } from '../services/api';

export default function PropertyCard({ property, onSelect }) {
  const alertStyle = getAlertStyle(property.alerta);
  const photoUrl = getMediaUrl(property.foto_portada);

  // Icono dinámico según la severidad del semáforo
  const renderAlertIcon = () => {
    const color = property.alerta?.color?.toLowerCase();
    if (color === 'rojo') return <AlertCircle className="w-5 h-5 animate-pulse" />;
    if (color === 'amarillo') return <AlertTriangle className="w-5 h-5" />;
    if (color === 'naranja') return <AlertTriangle className="w-5 h-5" />;
    return <ShieldCheck className="w-5 h-5" />;
  };

  return (
    <div
      onClick={() => onSelect(property)}
      className={`group relative bg-white rounded-3xl overflow-hidden shadow-kiosk hover:shadow-kiosk-hover transition-all duration-200 cursor-pointer flex flex-col border-[3.5px] ${alertStyle.borderColor} hover:-translate-y-1`}
    >
      {/* BADGE SUPERIOR MUY VISIBLE (SEMÁFORO) */}
      <div className={`w-full ${alertStyle.badgeBg} ${alertStyle.badgeText} px-4 py-3 flex items-center justify-between shadow-sm`}>
        <div className="flex items-center gap-2 font-black text-sm uppercase tracking-wider truncate">
          {renderAlertIcon()}
          <span className="truncate">{property.alerta?.motivo || alertStyle.label}</span>
        </div>
        {property.alerta?.urgente && (
          <span className="bg-white text-red-600 text-xs font-black px-2 py-0.5 rounded-full uppercase shrink-0 shadow-sm animate-pulse">
            URGENTE
          </span>
        )}
      </div>

      {/* FOTO DE PORTADA GRANDE O PLACEHOLDER */}
      <div className="relative h-56 w-full bg-slate-100 overflow-hidden">
        {photoUrl ? (
          <img
            src={photoUrl}
            alt={property.nombre}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              // Fallback si la imagen falla al cargar
              e.target.onerror = null;
              e.target.style.display = 'none';
              e.target.parentElement.classList.add('flex', 'items-center', 'justify-center');
            }}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400 group-hover:bg-slate-200/70 transition-colors">
            <Building className="w-16 h-16 stroke-[1.25] text-slate-300 mb-1" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Sin foto de portada</span>
          </div>
        )}

        {/* Indicadores flotantes de archivos adjuntos */}
        <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
          {property.contrato_pdf && (
            <div className="bg-white/90 backdrop-blur-md text-red-600 p-2 rounded-xl shadow-md flex items-center gap-1 text-xs font-bold" title="Tiene contrato PDF">
              <FileText className="w-4 h-4" />
              <span className="hidden sm:inline">PDF</span>
            </div>
          )}
          {property.carpeta_videos_local && (
            <div className="bg-white/90 backdrop-blur-md text-blue-600 p-2 rounded-xl shadow-md flex items-center gap-1 text-xs font-bold" title="Tiene carpeta de videos en PC">
              <Folder className="w-4 h-4" />
              <span className="hidden sm:inline">PC</span>
            </div>
          )}
        </div>
      </div>

      {/* CUERPO DE LA TARJETA */}
      <div className="p-6 flex-1 flex flex-col justify-between">
        <div>
          {/* NOMBRE DE LA PROPIEDAD */}
          <h2 className="text-2xl font-black text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1 leading-tight" title={property.nombre}>
            {property.nombre}
          </h2>

          {/* MONTO DEL ARRIENDO */}
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Arriendo Mensual:</span>
            <span className="text-2xl font-extrabold text-slate-900">
              {formatCurrency(property.monto_arriendo)}
            </span>
          </div>

          {/* DATOS DE VIGENCIA / VENCIMIENTO */}
          <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs font-semibold text-slate-600">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-400">
                <Calendar className="w-3.5 h-3.5" /> Fin Contrato:
              </span>
              <span className="text-slate-800 font-bold">{formatDate(property.fecha_termino)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-400">
                <Calendar className="w-3.5 h-3.5" /> Último IPC:
              </span>
              <span className="text-slate-800 font-bold">{formatDate(property.fecha_ultimo_ipc)}</span>
            </div>
          </div>

          {/* AVISO / DÍA DE PAGO */}
          {property.aviso_pago ? (
            <div
              className={`mt-3 px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
                property.aviso_pago.dias_restantes === 0 ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
              }`}
            >
              <span aria-hidden="true">💰</span>
              <span>{property.aviso_pago.mensaje}</span>
            </div>
          ) : (
            property.dia_pago != null && (
              <p className="mt-3 text-xs font-semibold text-slate-400">Cobro: día {property.dia_pago}</p>
            )
          )}

          {/* ARRENDATARIO */}
          {property.arrendatario_nombre && (
            <div className="mt-3 pt-3 border-t border-slate-100">
              <div className="flex items-center gap-1.5 text-slate-600 truncate">
                <User className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="truncate font-medium text-slate-700">
                  {property.arrendatario_nombre}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* BOTÓN DE ACCIÓN RÁPIDA / VER DETALLE */}
        <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
          <span className="text-xs font-extrabold text-blue-600 group-hover:underline flex items-center gap-1">
            Ver detalle completo
          </span>
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-all duration-150 shadow-sm">
            <ArrowRight className="w-4 h-4" />
          </div>
        </div>
      </div>
    </div>
  );
}
