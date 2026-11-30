import React, { useState } from 'react';
import {
  X,
  Calendar,
  DollarSign,
  Folder,
  FileText,
  Trash2,
  ExternalLink,
  Building,
  AlertTriangle,
  CheckCircle,
  HardDrive,
  Loader2,
  Pencil,
  User,
  Phone,
  Mail
} from 'lucide-react';
import { formatCurrency, formatDate, getAlertStyle } from '../utils/formatters';
import { getMediaUrl, openLocalFolder, deletePropiedad } from '../services/api';

export default function PropertyModal({ property, onClose, onDeleteSuccess, onShowToast, onEdit }) {
  const [isOpeningFolder, setIsOpeningFolder] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  if (!property) return null;

  const alertStyle = getAlertStyle(property.alerta);
  const photoUrl = getMediaUrl(property.foto_portada);
  const pdfUrl = getMediaUrl(property.contrato_pdf);

  // Manejador para abrir la carpeta en el explorador de Windows
  const handleOpenFolder = async () => {
    if (!property.carpeta_videos_local) {
      onShowToast({
        type: 'warning',
        title: 'Sin Carpeta',
        message: 'Esta propiedad no tiene configurada una ruta local en el PC.'
      });
      return;
    }

    try {
      setIsOpeningFolder(true);
      const res = await openLocalFolder(property.id);
      onShowToast({
        type: 'success',
        title: 'Carpeta Abierta',
        message: res.message || 'Se abrió el explorador de archivos de Windows.'
      });
    } catch (err) {
      onShowToast({
        type: 'error',
        title: 'Error al abrir carpeta',
        message: err.message || 'No se pudo abrir la ruta en el PC. Verifique que exista.'
      });
    } finally {
      setIsOpeningFolder(false);
    }
  };

  // Manejador para eliminar propiedad
  const handleDelete = async () => {
    try {
      setIsDeleting(true);
      await deletePropiedad(property.id);
      onShowToast({
        type: 'success',
        title: 'Propiedad Eliminada',
        message: `La propiedad "${property.nombre}" fue eliminada correctamente.`
      });
      setShowDeleteConfirm(false);
      onDeleteSuccess(property.id);
      onClose();
    } catch (err) {
      onShowToast({
        type: 'error',
        title: 'Error al eliminar',
        message: err.message || 'No se pudo eliminar la propiedad.'
      });
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div
        className="relative bg-white w-full max-w-4xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ENCABEZADO CON SEMÁFORO DE ALERTA */}
        <div className={`${alertStyle.badgeBg} ${alertStyle.badgeText} px-6 py-4 flex items-center justify-between shadow-md`}>
          <div className="flex items-center gap-2.5 font-black text-base tracking-wide">
            <span className="p-1 rounded-full bg-white/20">
              <AlertTriangle className="w-5 h-5" />
            </span>
            <span>ESTADO: {property.alerta?.motivo || alertStyle.label}</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-black/20 hover:bg-black/40 text-white transition-colors"
            title="Cerrar (Esc)"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* CONTENIDO PRINCIPAL SCROLLEABLE */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6">
          
          {/* Header de la propiedad y precio */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-100">
            <div className="space-y-1">
              <span className="text-xs font-black uppercase tracking-widest text-slate-400">
                Ficha de Propiedad #{property.id}
              </span>
              <h2 className="text-3xl font-black text-slate-900 tracking-tight">
                {property.nombre}
              </h2>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:text-right shrink-0">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                Arriendo Mensual
              </span>
              <span className="text-3xl font-black text-slate-900">
                {formatCurrency(property.monto_arriendo)}
              </span>
            </div>
          </div>

          {/* GRID DE FECHAS CLAVE (MUY LEGIBLE PARA MODO KIOSCO) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-blue-50/60 border border-blue-100 rounded-2xl p-4">
              <div className="flex items-center gap-2 text-blue-700 text-xs font-bold uppercase tracking-wider mb-1">
                <Calendar className="w-4 h-4" />
                <span>Fecha de Inicio</span>
              </div>
              <p className="text-xl font-extrabold text-slate-800">
                {formatDate(property.fecha_inicio)}
              </p>
            </div>

            <div className="bg-amber-50/60 border border-amber-100 rounded-2xl p-4">
              <div className="flex items-center gap-2 text-amber-800 text-xs font-bold uppercase tracking-wider mb-1">
                <Calendar className="w-4 h-4" />
                <span>Fecha de Término</span>
              </div>
              <p className="text-xl font-extrabold text-slate-800">
                {formatDate(property.fecha_termino)}
              </p>
            </div>

            <div className="bg-emerald-50/60 border border-emerald-100 rounded-2xl p-4">
              <div className="flex items-center gap-2 text-emerald-800 text-xs font-bold uppercase tracking-wider mb-1">
                <Calendar className="w-4 h-4" />
                <span>Último Reajuste IPC</span>
              </div>
              <p className="text-xl font-extrabold text-slate-800">
                {formatDate(property.fecha_ultimo_ipc)}
              </p>
            </div>
          </div>

          {/* 💰 Pago mensual */}
          <div className="bg-amber-50/50 rounded-2xl p-4 border border-amber-100">
            <h3 className="text-xs font-black uppercase tracking-wider text-amber-800 mb-3">
              💰 Pago mensual
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-700 mb-1">Día de pago</p>
                <p className="text-base font-semibold text-slate-900">
                  {property.dia_pago != null ? `Día ${property.dia_pago} de cada mes` : (
                    <span className="text-slate-400">Sin registrar</span>
                  )}
                </p>
              </div>
              {property.proxima_fecha_pago && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-700 mb-1">Próximo cobro</p>
                  <p className="text-base font-semibold text-slate-900">{formatDate(property.proxima_fecha_pago)}</p>
                </div>
              )}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-700 mb-1">Estado</p>
                <p className="text-base font-semibold text-slate-900">
                  {property.estado_pago?.mensaje ? (
                    <span className={`inline-block px-2 py-1 rounded-lg text-sm font-bold ${
                      property.estado_pago?.codigo === 'atrasado' ? 'bg-red-100 text-red-800' :
                      property.estado_pago?.codigo === 'al_dia' ? 'bg-emerald-100 text-emerald-800' :
                      property.estado_pago?.codigo === 'adelantado' ? 'bg-blue-100 text-blue-800' :
                      'bg-slate-100 text-slate-700'
                    }`}>
                      {property.estado_pago.mensaje}
                    </span>
                  ) : (
                    <span className="text-slate-400">Sin registrar</span>
                  )}
                </p>
              </div>
            </div>
            {property.aviso_pago && (
              <p
                className={`mt-3 px-3 py-2 rounded-xl text-sm font-bold ${
                  property.aviso_pago.dias_restantes === 0 ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                }`}
              >
                {property.aviso_pago.mensaje}
              </p>
            )}
            <p className="mt-3 text-xs text-slate-500">
              Usa el botón «Renta pagada» de la tarjeta para registrar cada pago; para corregir varios meses, edita la propiedad.
            </p>
          </div>

          {/* 👤 Arrendatario */}
          <div className="bg-green-50/50 rounded-2xl p-4 border border-green-100">
            <h3 className="text-xs font-black uppercase tracking-wider text-green-800 mb-3 flex items-center gap-2">
              <User className="w-4 h-4" />
              <span>Arrendatario</span>
            </h3>

            <div className="space-y-3">
              {/* Nombre del Arrendatario */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-green-700 mb-1">
                  Nombre
                </p>
                <p className="text-base font-semibold text-slate-900">
                  {property.arrendatario_nombre || (
                    <span className="text-slate-400">Sin registrar</span>
                  )}
                </p>
              </div>

              {/* Teléfono */}
              {property.arrendatario_telefono && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-green-700 mb-1 flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /> Teléfono
                  </p>
                  <a
                    href={`tel:${property.arrendatario_telefono.replace(/\s/g, '')}`}
                    className="text-base font-semibold text-blue-600 hover:underline break-all"
                  >
                    {property.arrendatario_telefono}
                  </a>
                </div>
              )}

              {/* Email */}
              {property.arrendatario_email && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-green-700 mb-1 flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" /> Correo
                  </p>
                  <a
                    href={`mailto:${property.arrendatario_email}`}
                    className="text-base font-semibold text-blue-600 hover:underline break-all"
                  >
                    {property.arrendatario_email}
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* BOTÓN GIGANTE DESTACADO: ABRIR CARPETA DE VIDEOS EN PC */}
          <div className="bg-gradient-to-r from-slate-900 to-indigo-950 rounded-3xl p-6 text-white shadow-xl flex flex-col sm:flex-row items-center justify-between gap-6 border-2 border-indigo-500/30">
            <div className="space-y-1 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-2 text-indigo-300 text-xs font-black uppercase tracking-widest">
                <HardDrive className="w-4 h-4" />
                <span>Acceso Local en PC</span>
              </div>
              <h3 className="text-xl font-black">Carpeta de Videos y Evidencias</h3>
              <p className="text-xs text-slate-300 font-mono break-all max-w-lg">
                {property.carpeta_videos_local || '⚠️ No se ha configurado la ruta de carpeta local en el PC.'}
              </p>
            </div>

            <button
              onClick={handleOpenFolder}
              disabled={isOpeningFolder || !property.carpeta_videos_local}
              className={`w-full sm:w-auto px-7 py-4 rounded-2xl font-black text-base flex items-center justify-center gap-3 shadow-lg transition-all duration-200 shrink-0 cursor-pointer ${
                property.carpeta_videos_local
                  ? 'bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 shadow-orange-500/30 hover:scale-105 active:scale-95'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
              }`}
            >
              {isOpeningFolder ? (
                <>
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span>Abriendo explorador...</span>
                </>
              ) : (
                <>
                  <Folder className="w-6 h-6 fill-current" />
                  <span>📁 Abrir Carpeta de Videos en PC</span>
                </>
              )}
            </button>
          </div>

          {/* VISOR INTEGRADO DE PDF Y FOTO DE PORTADA */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            
            {/* Foto de Portada */}
            <div className="space-y-2">
              <h4 className="text-sm font-black uppercase tracking-wider text-slate-500 flex items-center gap-2">
                <Building className="w-4 h-4 text-blue-600" />
                <span>Foto de Portada</span>
              </h4>
              <div className="h-64 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden relative flex items-center justify-center">
                {photoUrl ? (
                  <img
                    src={photoUrl}
                    alt={property.nombre}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center p-6 text-slate-400">
                    <Building className="w-12 h-12 mx-auto stroke-[1.25] mb-2 text-slate-300" />
                    <p className="text-xs font-semibold">Sin imagen de portada cargada</p>
                  </div>
                )}
              </div>
            </div>

            {/* Visor de Contrato PDF */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-black uppercase tracking-wider text-slate-500 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-red-600" />
                  <span>Contrato de Arriendo</span>
                </h4>
                {pdfUrl && (
                  <a
                    href={pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 hover:underline"
                  >
                    <span>Abrir en nueva pestaña</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              <div className="h-64 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center relative">
                {pdfUrl ? (
                  <div className="w-full h-full flex flex-col">
                    <iframe
                      src={`${pdfUrl}#toolbar=0&navpanes=0`}
                      title={`Contrato ${property.nombre}`}
                      className="w-full flex-1 border-0"
                    />
                    <div className="bg-slate-200/90 py-1.5 px-3 flex justify-between items-center text-xs font-semibold text-slate-700">
                      <span>Vista previa de contrato</span>
                      <a
                        href={pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-700 hover:underline flex items-center gap-1 font-bold"
                      >
                        Descargar / Pantalla Completa <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="text-center p-6 text-slate-400">
                    <FileText className="w-12 h-12 mx-auto stroke-[1.25] mb-2 text-slate-300" />
                    <p className="text-xs font-semibold">No se ha adjuntado contrato en PDF</p>
                  </div>
                )}
              </div>
            </div>

          </div>

        </div>

        {/* PIE DEL MODAL CON ACCIONES */}
        <div className="bg-slate-50 px-6 sm:px-8 py-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
          
          {/* Zona de acciones: Eliminar y Editar */}
          <div className="flex flex-wrap items-center gap-3">
            {!showDeleteConfirm ? (
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 font-bold text-sm transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Eliminar Propiedad</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 bg-red-100 border border-red-300 p-1.5 rounded-2xl animate-in zoom-in-95">
                <span className="text-xs font-extrabold text-red-800 px-2">
                  ¿Confirmas eliminar?
                </span>
                <button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-black text-xs shadow transition-colors flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                >
                  {isDeleting && <Loader2 className="w-3 h-3 animate-spin" />}
                  <span>Sí, Eliminar</span>
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={isDeleting}
                  className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 rounded-xl font-bold text-xs border border-slate-300 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            )}

            <button
              onClick={() => onEdit && onEdit(property)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 hover:bg-blue-100 hover:border-blue-300 font-bold text-sm transition-colors cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
              <span>Editar Datos</span>
            </button>
          </div>

          {/* Botón Cerrar */}
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm shadow transition-colors ml-auto cursor-pointer"
          >
            Cerrar Ficha
          </button>
        </div>

      </div>
    </div>
  );
}
