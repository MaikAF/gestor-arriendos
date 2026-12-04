import React, { useState, useEffect } from 'react';
import {
  X,
  Building,
  DollarSign,
  Folder,
  FileText,
  Image as ImageIcon,
  Loader2,
  Trash2,
  Upload,
  AlertCircle,
  ExternalLink
} from 'lucide-react';
import { updatePropiedad, getMediaUrl } from '../services/api';
import DateInput from './DateInput';
import FolderPicker from './FolderPicker';
import AtrasoInput from './AtrasoInput';
import { validarContacto, validarDiaPago, validarMesesAtraso } from '../utils/validaciones';

export default function EditPropertyModal({ property, isOpen, onClose, onSuccess, onShowToast }) {
  const [formData, setFormData] = useState({
    nombre: '',
    monto_arriendo: '',
    fecha_inicio: '',
    fecha_termino: '',
    fecha_ultimo_ipc: '',
    carpeta_videos_local: '',
    arrendatario_nombre: '',
    arrendatario_telefono: '',
    arrendatario_email: '',
    dia_pago: '',
    meses_atraso: '',
  });

  const [fotoPortada, setFotoPortada] = useState(null);
  const [fotoPreview, setFotoPreview] = useState(null);
  const [eliminarFoto, setEliminarFoto] = useState(false);

  const [contratoPdf, setContratoPdf] = useState(null);
  const [eliminarContrato, setEliminarContrato] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    if (property && isOpen) {
      setFormData({
        nombre: property.nombre || '',
        monto_arriendo: property.monto_arriendo || '',
        fecha_inicio: property.fecha_inicio || '',
        fecha_termino: property.fecha_termino || '',
        fecha_ultimo_ipc: property.fecha_ultimo_ipc || '',
        carpeta_videos_local: property.carpeta_videos_local || '',
        arrendatario_nombre: property.arrendatario_nombre || '',
        arrendatario_telefono: property.arrendatario_telefono || '',
        arrendatario_email: property.arrendatario_email || '',
        dia_pago: property.dia_pago != null ? String(property.dia_pago) : '',
        meses_atraso: property.meses_atraso != null ? String(property.meses_atraso) : '',
      });
      setFotoPortada(null);
      setFotoPreview(property.foto_portada ? getMediaUrl(property.foto_portada) : null);
      setEliminarFoto(false);
      setContratoPdf(null);
      setEliminarContrato(false);
      setErrorMsg(null);
    }
  }, [property, isOpen]);

  if (!isOpen || !property) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleFotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFotoPortada(file);
      setFotoPreview(URL.createObjectURL(file));
      setEliminarFoto(false);
    }
  };

  const handleQuitarFoto = () => {
    setFotoPortada(null);
    setFotoPreview(null);
    setEliminarFoto(true);
  };

  const handlePdfChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setContratoPdf(file);
      setEliminarContrato(false);
    }
  };

  const handleQuitarPdf = () => {
    setContratoPdf(null);
    setEliminarContrato(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!formData.nombre.trim()) {
      setErrorMsg('El nombre de la propiedad es obligatorio.');
      return;
    }
    if (!formData.monto_arriendo || Number(formData.monto_arriendo) <= 0) {
      setErrorMsg('Por favor ingresa un monto de arriendo válido.');
      return;
    }
    if (!formData.fecha_inicio || !formData.fecha_termino || !formData.fecha_ultimo_ipc) {
      setErrorMsg('Todas las fechas (Inicio, Término y Último IPC) son requeridas.');
      return;
    }

    // Validación del contacto del arrendatario
    const errorContacto = validarContacto({
      nombre: formData.arrendatario_nombre,
      telefono: formData.arrendatario_telefono,
      email: formData.arrendatario_email,
    });
    if (errorContacto) {
      setErrorMsg(errorContacto);
      return;
    }
    const errorDiaPago = validarDiaPago(formData.dia_pago);
    if (errorDiaPago) {
      setErrorMsg(errorDiaPago);
      return;
    }
    const errorMesesAtraso = validarMesesAtraso(formData.meses_atraso);
    if (errorMesesAtraso) {
      setErrorMsg(errorMesesAtraso);
      return;
    }

    try {
      setIsSubmitting(true);
      const dataToSend = new FormData();
      dataToSend.append('nombre', formData.nombre.trim());
      dataToSend.append('monto_arriendo', formData.monto_arriendo);
      dataToSend.append('fecha_inicio', formData.fecha_inicio);
      dataToSend.append('fecha_termino', formData.fecha_termino);
      dataToSend.append('fecha_ultimo_ipc', formData.fecha_ultimo_ipc);
      
      if (formData.carpeta_videos_local) {
        dataToSend.append('carpeta_videos_local', formData.carpeta_videos_local.trim());
      }
      if (fotoPortada) {
        dataToSend.append('foto_portada', fotoPortada);
      }
      dataToSend.append('eliminar_foto', eliminarFoto ? 'true' : 'false');

      if (contratoPdf) {
        dataToSend.append('contrato_pdf', contratoPdf);
      }
      dataToSend.append('eliminar_contrato', eliminarContrato ? 'true' : 'false');

      // Campos de arrendatario: siempre agregarlos, recortados
      dataToSend.append('arrendatario_nombre', formData.arrendatario_nombre.trim());
      dataToSend.append('arrendatario_telefono', formData.arrendatario_telefono.trim());
      dataToSend.append('arrendatario_email', formData.arrendatario_email.trim());
      dataToSend.append('dia_pago', String(formData.dia_pago).trim());
      dataToSend.append('meses_atraso', String(formData.meses_atraso).trim());

      const updated = await updatePropiedad(property.id, dataToSend);
      onShowToast({
        type: 'success',
        title: 'Propiedad Actualizada',
        message: `Los cambios en "${updated.nombre}" se guardaron exitosamente.`,
      });
      onSuccess(updated);
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Error al actualizar la propiedad.');
      onShowToast({
        type: 'error',
        title: 'Error de Actualización',
        message: err.message || 'No se pudo actualizar la propiedad.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div
        className="relative bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ENCABEZADO */}
        <div className="bg-gradient-to-r from-blue-700 to-indigo-700 px-6 py-5 flex items-center justify-between text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/15 rounded-2xl">
              <Building className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-black tracking-tight">
                Editar Propiedad #{property.id}
              </h2>
              <p className="text-xs text-blue-100 font-medium">
                Actualiza los datos, fechas de vigencia y archivos adjuntos.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            title="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* FORMULARIO SCROLLEABLE */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-8 overflow-y-auto space-y-6">
          
          {/* Mensaje de Error */}
          {errorMsg && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-center gap-3 text-red-700 text-xs font-semibold">
              <AlertCircle className="w-5 h-5 shrink-0 text-red-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* DATOS BÁSICOS */}
          <div className="space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
              Información General
            </h3>

            {/* Nombre */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nombre o Identificador de la Propiedad <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="nombre"
                required
                value={formData.nombre}
                onChange={handleChange}
                placeholder="Ej: Depto 301 - Condominio Vista Parque"
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-50 text-sm font-semibold text-slate-900 outline-none transition-all"
              />
            </div>

            {/* Monto de Arriendo */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Canon de Arriendo Mensual ($ CLP) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <DollarSign className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="number"
                  name="monto_arriendo"
                  required
                  min="0"
                  step="1"
                  value={formData.monto_arriendo}
                  onChange={handleChange}
                  placeholder="Ej: 650000"
                  className="w-full pl-10 pr-4 py-3 rounded-2xl border border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-50 text-sm font-semibold text-slate-900 outline-none transition-all"
                />
              </div>
            </div>

            {/* Día de pago mensual */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Día de Pago (1–31) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="dia_pago"
                required
                min={1}
                max={31}
                step={1}
                inputMode="numeric"
                value={formData.dia_pago}
                onChange={handleChange}
                placeholder="Ej: 5"
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-50 text-sm font-semibold text-slate-900 outline-none transition-all"
              />
              <p className="text-[11px] text-slate-500 mt-1">Día del mes en que se cobra el arriendo. Si el mes no tiene ese día, se usa el último.</p>
              {property && property.dia_pago == null && (
                <p className="text-xs text-amber-600 font-medium mt-1">
                  Esta propiedad no tiene día de pago registrado: complétalo para poder guardar.
                </p>
              )}
            </div>

            {/* Estado de pago mensual */}
            <div>
              <AtrasoInput
                name="meses_atraso"
                value={formData.meses_atraso}
                onChange={(val) => setFormData(prev => ({ ...prev, meses_atraso: val }))}
                size="sm"
              />
              {property && property.meses_atraso == null && (
                <p className="text-xs text-amber-600 font-medium mt-1">
                  Esta propiedad no tiene estado de pago registrado. Indica cuántos meses debe.
                </p>
              )}
            </div>
          </div>

          {/* FECHAS DE CONTRATO E IPC */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
              Vigencia y Reajustes
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Inicio Contrato <span className="text-red-500">*</span>
                </label>
                <DateInput
                  name="fecha_inicio"
                  value={formData.fecha_inicio}
                  onChange={handleChange}
                  required
                  variant="edit"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Término Contrato <span className="text-red-500">*</span>
                </label>
                <DateInput
                  name="fecha_termino"
                  value={formData.fecha_termino}
                  onChange={handleChange}
                  required
                  variant="edit"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Último Reajuste IPC <span className="text-red-500">*</span>
                </label>
                <DateInput
                  name="fecha_ultimo_ipc"
                  value={formData.fecha_ultimo_ipc}
                  onChange={handleChange}
                  required
                  variant="edit"
                />
              </div>
            </div>
          </div>

          {/* 👤 Arrendatario */}
          <div className="bg-green-50/50 p-4 rounded-2xl border border-green-100 space-y-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-green-800">
              👤 Arrendatario
            </h3>

            {/* Nombre del Arrendatario * */}
            <div>
              <label className="block text-xs font-bold text-green-700 mb-1">
                Nombre del Arrendatario <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="arrendatario_nombre"
                value={formData.arrendatario_nombre}
                onChange={handleChange}
                placeholder="Ej: María González"
                maxLength={120}
                required
                autoComplete="off"
                className="w-full px-4 py-3 rounded-2xl border border-green-300 focus:border-green-600 focus:ring-4 focus:ring-green-50 text-sm font-semibold text-slate-900 outline-none transition-all"
              />
              {property && !property.arrendatario_nombre && (
                <p className="text-xs text-amber-600 font-medium mt-1">
                  Esta propiedad no tiene arrendatario registrado: complétalo para poder guardar.
                </p>
              )}
            </div>

            {/* Teléfono */}
            <div>
              <label className="block text-xs font-bold text-green-700 mb-1">
                Teléfono
              </label>
              <input
                type="tel"
                name="arrendatario_telefono"
                value={formData.arrendatario_telefono}
                onChange={handleChange}
                placeholder="+56 9 1234 5678"
                maxLength={30}
                className="w-full px-4 py-3 rounded-2xl border border-green-300 focus:border-green-600 focus:ring-4 focus:ring-green-50 text-sm font-semibold text-slate-900 outline-none transition-all placeholder:text-slate-500"
              />
            </div>

            {/* Correo */}
            <div>
              <label className="block text-xs font-bold text-green-700 mb-1">
                Correo
              </label>
              <input
                type="email"
                name="arrendatario_email"
                value={formData.arrendatario_email}
                onChange={handleChange}
                placeholder="correo@ejemplo.cl"
                maxLength={254}
                className="w-full px-4 py-3 rounded-2xl border border-green-300 focus:border-green-600 focus:ring-4 focus:ring-green-50 text-sm font-semibold text-slate-900 outline-none transition-all placeholder:text-slate-500"
              />
            </div>
          </div>

          {/* CARPETA LOCAL DE VIDEOS */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
              Integración con Carpeta Local
            </h3>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Ruta Local en Windows (Videos / Fotos)
              </label>
              <FolderPicker
                name="carpeta_videos_local"
                value={formData.carpeta_videos_local}
                onChange={handleChange}
                placeholder="Ej: D:\Inmuebles\Depto301\Videos"
                icon={<Folder className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />}
                inputClassName="w-full pl-10 pr-4 py-3 rounded-2xl border border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-50 text-xs font-mono text-slate-800 outline-none transition-all"
                onError={(mensaje) => setErrorMsg(mensaje)}
              />
            </div>
          </div>

          {/* ARCHIVOS ADJUNTOS */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
              Archivos Multimedia y Documentación
            </h3>

            {/* Foto de portada */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
              <span className="text-xs font-bold text-slate-700 block">
                Foto de Portada
              </span>

              {fotoPreview && !eliminarFoto ? (
                <div className="flex items-center gap-4">
                  <img
                    src={fotoPreview}
                    alt="Vista previa"
                    className="w-20 h-20 rounded-xl object-cover border border-slate-200 shadow-sm"
                  />
                  <div className="space-y-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl text-xs font-bold text-slate-700 cursor-pointer shadow-sm">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Cambiar Imagen</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFotoChange}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={handleQuitarFoto}
                      className="block text-xs font-bold text-red-600 hover:underline cursor-pointer"
                    >
                      Eliminar foto de portada
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="flex items-center justify-center gap-2 p-4 border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl cursor-pointer bg-white transition-colors">
                    <ImageIcon className="w-5 h-5 text-slate-400" />
                    <span className="text-xs font-bold text-slate-600">
                      {eliminarFoto ? 'Foto marcada para eliminar. Haz clic para subir otra.' : 'Subir nueva foto de portada'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFotoChange}
                      className="hidden"
                    />
                  </label>
                </div>
              )}
            </div>

            {/* Contrato PDF */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
              <span className="text-xs font-bold text-slate-700 block">
                Contrato Firmado (PDF)
              </span>

              {(property.contrato_pdf || contratoPdf) && !eliminarContrato ? (
                <div className="flex items-center justify-between p-3 bg-white rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2.5 text-xs font-bold text-slate-800">
                    <FileText className="w-5 h-5 text-red-500" />
                    <span>{contratoPdf ? contratoPdf.name : 'Contrato PDF actual adjunto'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg cursor-pointer">
                      Reemplazar
                      <input
                        type="file"
                        accept="application/pdf"
                        onChange={handlePdfChange}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={handleQuitarPdf}
                      className="p-1 text-slate-400 hover:text-red-600"
                      title="Quitar contrato"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="flex items-center justify-center gap-2 p-4 border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl cursor-pointer bg-white transition-colors">
                    <FileText className="w-5 h-5 text-slate-400" />
                    <span className="text-xs font-bold text-slate-600">
                      {eliminarContrato ? 'Contrato marcado para eliminar. Haz clic para subir otro.' : 'Subir nuevo contrato en PDF'}
                    </span>
                    <input
                      type="file"
                      accept="application/pdf"
                      onChange={handlePdfChange}
                      className="hidden"
                    />
                  </label>
                </div>
              )}
            </div>

          </div>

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
              className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black tracking-wide shadow-md shadow-blue-600/25 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isSubmitting ? 'Guardando...' : 'Guardar Cambios'}</span>
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
