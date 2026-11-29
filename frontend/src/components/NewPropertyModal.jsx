import React, { useState } from 'react';
import {
  X,
  Upload,
  Building,
  DollarSign,
  Folder,
  FileText,
  Image as ImageIcon,
  Loader2,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { createPropiedad } from '../services/api';
import DateInput from './DateInput';
import FolderPicker from './FolderPicker';
import AtrasoInput from './AtrasoInput';
import { validarContacto, validarDiaPago, validarMesesAtraso } from '../utils/validaciones';

export default function NewPropertyModal({ isOpen, onClose, onSuccess, onShowToast }) {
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
    meses_atraso: '0',
  });

  const [fotoPortada, setFotoPortada] = useState(null);
  const [fotoPreview, setFotoPreview] = useState(null);
  const [contratoPdf, setContratoPdf] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  if (!isOpen) return null;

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
    }
  };

  const handlePdfChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setContratoPdf(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg(null);

    // Validaciones básicas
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
      
      if (formData.carpeta_videos_local.trim()) {
        dataToSend.append('carpeta_videos_local', formData.carpeta_videos_local.trim());
      }
      if (fotoPortada) {
        dataToSend.append('foto_portada', fotoPortada);
      }
      if (contratoPdf) {
        dataToSend.append('contrato_pdf', contratoPdf);
      }
      // Campos de arrendatario: siempre agregarlos, recortados
      dataToSend.append('arrendatario_nombre', formData.arrendatario_nombre.trim());
      dataToSend.append('arrendatario_telefono', formData.arrendatario_telefono.trim());
      dataToSend.append('arrendatario_email', formData.arrendatario_email.trim());
      dataToSend.append('dia_pago', String(formData.dia_pago).trim());
      dataToSend.append('meses_atraso', String(formData.meses_atraso).trim());

      const created = await createPropiedad(dataToSend);
      onShowToast({
        type: 'success',
        title: 'Propiedad Creada',
        message: `La propiedad "${created.nombre}" se ha registrado exitosamente.`
      });
      onSuccess(created);
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Error al registrar la propiedad. Revisa los datos.');
      onShowToast({
        type: 'error',
        title: 'Error de Guardado',
        message: err.message || 'No se pudo crear la propiedad.'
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
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-5 flex items-center justify-between text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/15 rounded-2xl">
              <Building className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-black tracking-tight">
                Registrar Nueva Propiedad
              </h2>
              <p className="text-xs text-blue-100 font-medium">
                Completa los datos de la propiedad y adjunta los archivos necesarios.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            title="Cerrar"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* MENSAJE DE ERROR GLOBAL SI APLICA */}
        {errorMsg && (
          <div className="bg-red-50 border-b border-red-200 px-6 py-3 flex items-center gap-3 text-red-700 text-sm font-semibold">
            <AlertCircle className="w-5 h-5 shrink-0 text-red-500" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* FORMULARIO */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-8 overflow-y-auto space-y-6 flex-1">
          
          {/* Nombre de la propiedad */}
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-slate-600 mb-2">
              Nombre de la Propiedad *
            </label>
            <input
              type="text"
              name="nombre"
              value={formData.nombre}
              onChange={handleChange}
              placeholder="Ej: Depto 302 Edificio Central / Casa Las Condes"
              className="w-full px-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-100 transition-all font-semibold text-slate-800 text-base placeholder:text-slate-400"
              required
            />
          </div>

          {/* Monto de arriendo */}
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-slate-600 mb-2">
              Monto del Arriendo ($ CLP) *
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-extrabold text-lg">
                $
              </span>
              <input
                type="number"
                name="monto_arriendo"
                value={formData.monto_arriendo}
                onChange={handleChange}
                placeholder="650000"
                min="0"
                step="1000"
                className="w-full pl-9 pr-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-100 transition-all font-bold text-slate-800 text-base placeholder:text-slate-400"
                required
              />
            </div>
          </div>

          {/* Día de pago mensual */}
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-slate-600 mb-2">
              Día de Pago (1–31) *
            </label>
            <input
              type="number"
              name="dia_pago"
              value={formData.dia_pago}
              onChange={handleChange}
              placeholder="Ej: 5"
              min={1}
              max={31}
              step={1}
              inputMode="numeric"
              className="w-full sm:w-40 px-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-100 transition-all font-bold text-slate-800 text-base placeholder:text-slate-400"
              required
            />
            <p className="text-xs text-slate-500 mt-1.5">Día del mes en que se cobra el arriendo. Si el mes no tiene ese día, se usa el último.</p>
          </div>

          {/* Estado de pago mensual */}
          <div>
            <AtrasoInput
              name="meses_atraso"
              value={formData.meses_atraso}
              onChange={(val) => setFormData(prev => ({ ...prev, meses_atraso: val }))}
              size="md"
            />
          </div>

          {/* Grid de 3 Fechas: Inicio, Término, Último IPC */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-600 mb-2">
                Fecha Inicio *
              </label>
              <DateInput
                name="fecha_inicio"
                value={formData.fecha_inicio}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-600 mb-2">
                Fecha Término *
              </label>
              <DateInput
                name="fecha_termino"
                value={formData.fecha_termino}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-600 mb-2">
                Fecha Último IPC *
              </label>
              <DateInput
                name="fecha_ultimo_ipc"
                value={formData.fecha_ultimo_ipc}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          {/* Ruta local en PC para carpeta de videos */}
          <div className="bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100 space-y-2">
            <label className="block text-xs font-black uppercase tracking-wider text-indigo-900">
              📁 Ruta de Carpeta en PC (Videos / Evidencias)
            </label>
            <FolderPicker
              name="carpeta_videos_local"
              value={formData.carpeta_videos_local}
              onChange={handleChange}
              placeholder="C:\Videos_Propiedades\Depto 1"
              inputClassName="w-full px-4 py-3 rounded-xl bg-white border border-indigo-200 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100 transition-all font-mono text-sm text-slate-800 placeholder:text-slate-400"
              onError={(mensaje) => setErrorMsg(mensaje)}
            />
            <p className="text-xs text-indigo-700 font-medium">
              Esta ruta permitirá abrir la carpeta directamente en el explorador de Windows al presionar el botón en la ficha.
            </p>
          </div>

          {/* 👤 Arrendatario */}
          <div className="bg-green-50/50 p-4 rounded-2xl border border-green-100 space-y-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-green-800">
              👤 Arrendatario
            </h3>

            {/* Nombre del Arrendatario * */}
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-green-700 mb-2">
                Nombre del Arrendatario *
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
                className="w-full px-4 py-3.5 rounded-2xl bg-white border border-green-300 focus:bg-white focus:border-green-600 focus:ring-4 focus:ring-green-100 transition-all font-semibold text-slate-800 text-base placeholder:text-slate-400"
              />
            </div>

            {/* Teléfono */}
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-green-700 mb-2">
                Teléfono
              </label>
              <input
                type="tel"
                name="arrendatario_telefono"
                value={formData.arrendatario_telefono}
                onChange={handleChange}
                placeholder="+56 9 1234 5678"
                maxLength={30}
                className="w-full px-4 py-3.5 rounded-2xl bg-white border border-green-300 focus:bg-white focus:border-green-600 focus:ring-4 focus:ring-green-100 transition-all font-semibold text-slate-800 text-base placeholder:text-slate-400"
              />
            </div>

            {/* Correo */}
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-green-700 mb-2">
                Correo
              </label>
              <input
                type="email"
                name="arrendatario_email"
                value={formData.arrendatario_email}
                onChange={handleChange}
                placeholder="correo@ejemplo.cl"
                maxLength={254}
                className="w-full px-4 py-3.5 rounded-2xl bg-white border border-green-300 focus:bg-white focus:border-green-600 focus:ring-4 focus:ring-green-100 transition-all font-semibold text-slate-800 text-base placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Selectores de archivos: Foto de portada y Contrato PDF */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Foto de Portada */}
            <div className="space-y-2">
              <label className="block text-xs font-black uppercase tracking-wider text-slate-600">
                🖼️ Foto de Portada
              </label>
              <label className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-2xl p-4 flex flex-col items-center justify-center cursor-pointer transition-colors bg-slate-50/60 hover:bg-blue-50/40 relative min-h-[140px]">
                {fotoPreview ? (
                  <div className="w-full h-full flex flex-col items-center">
                    <img
                      src={fotoPreview}
                      alt="Preview"
                      className="h-20 w-auto object-cover rounded-lg shadow mb-2"
                    />
                    <span className="text-xs font-bold text-blue-600 truncate max-w-full">
                      {fotoPortada?.name}
                    </span>
                  </div>
                ) : (
                  <>
                    <ImageIcon className="w-8 h-8 text-slate-400 mb-1" />
                    <span className="text-xs font-bold text-slate-700">Subir imagen</span>
                    <span className="text-[10px] text-slate-400 mt-0.5">JPG, PNG o WEBP</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFotoChange}
                  className="hidden"
                />
              </label>
            </div>

            {/* Contrato PDF */}
            <div className="space-y-2">
              <label className="block text-xs font-black uppercase tracking-wider text-slate-600">
                📄 Contrato de Arriendo (PDF)
              </label>
              <label className="border-2 border-dashed border-slate-300 hover:border-red-500 rounded-2xl p-4 flex flex-col items-center justify-center cursor-pointer transition-colors bg-slate-50/60 hover:bg-red-50/40 relative min-h-[140px]">
                {contratoPdf ? (
                  <div className="text-center p-2">
                    <FileText className="w-8 h-8 text-red-600 mx-auto mb-1" />
                    <span className="text-xs font-bold text-red-700 block truncate max-w-[180px]">
                      {contratoPdf.name}
                    </span>
                    <span className="text-[10px] text-emerald-600 font-bold mt-1 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Archivo PDF listo
                    </span>
                  </div>
                ) : (
                  <>
                    <FileText className="w-8 h-8 text-slate-400 mb-1" />
                    <span className="text-xs font-bold text-slate-700">Subir contrato</span>
                    <span className="text-[10px] text-slate-400 mt-0.5">Formato PDF</span>
                  </>
                )}
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handlePdfChange}
                  className="hidden"
                />
              </label>
            </div>

          </div>

          {/* PIE DEL FORMULARIO CON BOTÓN DE GUARDADO */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-5 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-7 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-sm shadow-lg shadow-blue-600/30 transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Guardando...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  <span>Guardar Propiedad</span>
                </>
              )}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
