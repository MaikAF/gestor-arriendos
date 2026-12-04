import React, { useState, useEffect, useMemo } from 'react';
import Header from './components/Header';
import PropertyCard from './components/PropertyCard';
import PropertyModal from './components/PropertyModal';
import NewPropertyModal from './components/NewPropertyModal';
import EditPropertyModal from './components/EditPropertyModal';
import SpreadsheetPreview from './components/SpreadsheetPreview';
import SpreadsheetModal from './components/SpreadsheetModal';
import Toast from './components/Toast';
import { fetchPropiedades, fetchHojaCalculo, deleteHojaCalculo, openHojaCalculo, registrarPago, enviarLatido } from './services/api';
import {
  Building2,
  AlertTriangle,
  CheckCircle2,
  DollarSign,
  Search,
  Plus,
  RefreshCw,
  ServerCrash,
  Sparkles,
  TrendingUp,
  FolderOpen
} from 'lucide-react';
import { formatCurrency } from './utils/formatters';
import { requiereAtencion } from './utils/atencion';

export default function App() {
  const [propiedades, setPropiedades] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Estado Hoja de Cálculo
  const [spreadsheet, setSpreadsheet] = useState(null);
  const [isSpreadsheetLoading, setIsSpreadsheetLoading] = useState(true);
  const [isSpreadsheetModalOpen, setIsSpreadsheetModalOpen] = useState(false);
  const [isOpeningSpreadsheet, setIsOpeningSpreadsheet] = useState(false);

  // Filtro activo: 'all' | 'attention'
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Modales Propiedad
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Notificaciones Toast
  const [toast, setToast] = useState(null);

  const showToast = ({ type = 'info', title, message, action, duration }) => {
    setToast({ type, title, message, action, duration });
  };

  // Cargar propiedades del backend
  const loadData = async (isBackground = false) => {
    if (!isBackground) setIsLoading(true);
    else setIsRefreshing(true);
    setError(null);

    try {
      const data = await fetchPropiedades();
      setPropiedades(data);
    } catch (err) {
      console.error("Error al cargar propiedades:", err);
      setError(err.message || "No se pudo conectar con el servidor. Si cerraste la aplicación, ábrela de nuevo desde el acceso directo Gestor Inmobiliario.");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  // Cargar datos de la hoja de cálculo
  const loadSpreadsheetData = async (sheetName = null) => {
    try {
      setIsSpreadsheetLoading(true);
      const data = await fetchHojaCalculo(sheetName);
      setSpreadsheet(data);
    } catch (err) {
      console.error("Error al cargar hoja de cálculo:", err);
    } finally {
      setIsSpreadsheetLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    loadSpreadsheetData();
  }, []);

  // Manejo de tecla Escape para cerrar modales
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSelectedProperty(null);
        setIsNewModalOpen(false);
        setIsEditModalOpen(false);
        setIsSpreadsheetModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Enviar latido al servidor para mantener la sesión viva
  useEffect(() => {
    enviarLatido();
    const intervalo = setInterval(enviarLatido, 20000);
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        enviarLatido();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      clearInterval(intervalo);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Manejador para abrir la hoja de cálculo en Windows
  const handleOpenNativeSpreadsheet = async () => {
    try {
      setIsOpeningSpreadsheet(true);
      const res = await openHojaCalculo();
      showToast({
        type: 'success',
        title: 'Abriendo en PC',
        message: res.message || 'Se ejecutó la apertura local en Windows.'
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Error al abrir archivo',
        message: err.message || 'No se pudo abrir el archivo en el sistema.'
      });
    } finally {
      setIsOpeningSpreadsheet(false);
    }
  };

  // Manejador para desvincular la hoja de cálculo
  const handleUnlinkSpreadsheet = async () => {
    try {
      await deleteHojaCalculo();
      showToast({
        type: 'info',
        title: 'Hoja Desvinculada',
        message: 'La hoja de cálculo ha sido desvinculada del panel.'
      });
      loadSpreadsheetData();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Error al desvincular',
        message: err.message
      });
    }
  };

  // Propiedades que requieren atención (alerta roja, amarilla, naranja o urgente, o con meses de atraso)
  const propertiesRequiringAttention = useMemo(() => {
    return propiedades.filter(requiereAtencion);
  }, [propiedades]);

  // Lista filtrada según pestaña y búsqueda
  const filteredProperties = useMemo(() => {
    let list = activeFilter === 'attention' ? propertiesRequiringAttention : propiedades;

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      list = list.filter((p) =>
        p.nombre?.toLowerCase().includes(term) ||
        p.alerta?.motivo?.toLowerCase().includes(term) ||
        p.estado_pago?.mensaje?.toLowerCase().includes(term) ||
        p.carpeta_videos_local?.toLowerCase().includes(term) ||
        p.arrendatario_nombre?.toLowerCase().includes(term)
      );
    }

    return list;
  }, [propiedades, activeFilter, propertiesRequiringAttention, searchTerm]);

  // Métricas financieras y de estado
  const totalMonthlyIncome = useMemo(() => {
    return propiedades.reduce((sum, p) => sum + (Number(p.monto_arriendo) || 0), 0);
  }, [propiedades]);

  // Manejador tras crear una propiedad
  const handlePropertyCreated = (newProp) => {
    setPropiedades((prev) => [newProp, ...prev]);
    loadData(true); // Refresca para asegurar cálculo de alerta
  };

  // Manejador tras editar una propiedad
  const handlePropertyUpdated = (updatedProp) => {
    setPropiedades((prev) => prev.map((p) => p.id === updatedProp.id ? updatedProp : p));
    if (selectedProperty?.id === updatedProp.id) {
      setSelectedProperty(updatedProp);
    }
    loadData(true);
  };

  // Manejador para registrar pago (botón "Renta pagada" en la tarjeta)
  const handleRegistrarPago = async (property, cantidad = 1) => {
    try {
      const updatedProp = await registrarPago(property.id, cantidad);
      setPropiedades((prev) => prev.map((p) => p.id === updatedProp.id ? updatedProp : p));
      if (selectedProperty?.id === updatedProp.id) {
        setSelectedProperty(updatedProp);
      }
      const estado = updatedProp.estado_pago?.mensaje || '';
      if (cantidad === 1) {
        showToast({
          type: 'success',
          title: '💰 Pago registrado',
          message: `${updatedProp.nombre}: ${estado}`,
          duration: 8000,
          action: { label: 'Deshacer', onClick: () => handleRegistrarPago(updatedProp, -1).catch(() => {}) },
        });
      } else {
        showToast({ type: 'info', title: 'Pago deshecho', message: `${updatedProp.nombre}: ${estado}` });
      }
      return updatedProp;
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Error al registrar pago',
        message: err.detail || err.message || 'No se pudo registrar el pago.',
      });
      throw err;
    }
  };

  // Abrir modal de edición
  const handleOpenEditProperty = (prop) => {
    setEditingProperty(prop);
    setIsEditModalOpen(true);
  };

  // Manejador tras eliminar una propiedad
  const handlePropertyDeleted = (deletedId) => {
    setPropiedades((prev) => prev.filter((p) => p.id !== deletedId));
    if (selectedProperty?.id === deletedId) {
      setSelectedProperty(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100/80 flex flex-col font-sans text-slate-800">
      
      {/* HEADER TIPO KIOSCO */}
      <Header
        activeFilter={activeFilter}
        setActiveFilter={setActiveFilter}
        totalCount={propiedades.length}
        attentionCount={propertiesRequiringAttention.length}
        onOpenNewPropertyModal={() => setIsNewModalOpen(true)}
        onRefresh={() => loadData(true)}
        isRefreshing={isRefreshing}
      />

      {/* CONTENEDOR PRINCIPAL */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        
        {/* BANNER DE RESUMEN EJECUTIVO (ESTADÍSTICAS RÁPIDAS PARA REVISIÓN SEMANAL) */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Total Propiedades
              </span>
              <span className="text-2xl font-black text-slate-900">
                {propiedades.length} <span className="text-xs font-semibold text-slate-500">unidades</span>
              </span>
            </div>
          </div>

          <div className={`p-5 rounded-3xl border shadow-sm flex items-center gap-4 transition-colors ${
            propertiesRequiringAttention.length > 0
              ? 'bg-amber-500/10 border-amber-300 text-amber-900'
              : 'bg-emerald-500/10 border-emerald-300 text-emerald-900'
          }`}>
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
              propertiesRequiringAttention.length > 0
                ? 'bg-amber-500 text-white shadow-md shadow-amber-500/20'
                : 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
            }`}>
              {propertiesRequiringAttention.length > 0 ? (
                <AlertTriangle className="w-6 h-6" />
              ) : (
                <CheckCircle2 className="w-6 h-6" />
              )}
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider block opacity-75">
                Estado de Alertas
              </span>
              <span className="text-2xl font-black">
                {propertiesRequiringAttention.length > 0 ? (
                  `${propertiesRequiringAttention.length} Requieren Acción`
                ) : (
                  '100% Al Día'
                )}
              </span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Recaudación Mensual Estimada
              </span>
              <span className="text-2xl font-black text-slate-900">
                {formatCurrency(totalMonthlyIncome)}
              </span>
            </div>
          </div>

        </section>

        {/* VISTA PREVIA DE HOJA DE CÁLCULO */}
        <SpreadsheetPreview
          spreadsheet={spreadsheet}
          isLoading={isSpreadsheetLoading}
          onOpenModal={() => setIsSpreadsheetModalOpen(true)}
          onOpenNative={handleOpenNativeSpreadsheet}
          onUnlink={handleUnlinkSpreadsheet}
          onSelectSheet={(sheet) => loadSpreadsheetData(sheet)}
          isOpening={isOpeningSpreadsheet}
        />

        {/* BARRA DE BÚSQUEDA Y ESTADO DE FILTRO */}
        <section className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por nombre de propiedad, arrendatario o estado..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-sm font-medium outline-none transition-all"
            />
          </div>
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 px-3 py-2"
            >
              Limpiar búsqueda
            </button>
          )}
        </section>

        {/* ESTADO DE ERROR DE CONEXIÓN */}
        {error && (
          <div className="bg-red-50 border-2 border-red-200 rounded-3xl p-6 sm:p-8 text-center space-y-3">
            <ServerCrash className="w-12 h-12 text-red-500 mx-auto" />
            <h3 className="text-lg font-black text-red-900">No se pudo conectar con el Backend</h3>
            <p className="text-sm text-red-700 max-w-md mx-auto">{error}</p>
            <button
              onClick={() => loadData()}
              className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-bold rounded-xl shadow transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reintentar Conexión</span>
            </button>
          </div>
        )}

        {/* ESTADO DE CARGA */}
        {isLoading && (
          <div className="py-20 flex flex-col items-center justify-center gap-4 text-slate-400">
            <div className="w-12 h-12 rounded-full border-4 border-blue-600 border-t-transparent animate-spin"></div>
            <p className="font-bold text-sm text-slate-600 tracking-wide uppercase">
              Cargando panel de arriendos...
            </p>
          </div>
        )}

        {/* GRID PRINCIPAL DE TARJETAS GRANDES */}
        {!isLoading && !error && (
          <>
            {filteredProperties.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                {filteredProperties.map((propiedad) => (
                  <PropertyCard
                    key={propiedad.id}
                    property={propiedad}
                    onSelect={(prop) => setSelectedProperty(prop)}
                    onRegistrarPago={handleRegistrarPago}
                  />
                ))}
              </div>
            ) : (
              /* ESTADOS VACÍOS */
              <div className="bg-white border-2 border-dashed border-slate-300 rounded-3xl p-12 text-center max-w-lg mx-auto space-y-4 shadow-sm">
                {activeFilter === 'attention' ? (
                  <>
                    <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
                      <Sparkles className="w-8 h-8" />
                    </div>
                    <h3 className="text-2xl font-black text-slate-900">¡Todo al día!</h3>
                    <p className="text-slate-500 text-sm">
                      No hay contratos venciendo próximamente ni reajustes de IPC pendientes de revisión.
                    </p>
                    <button
                      onClick={() => setActiveFilter('all')}
                      className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold rounded-xl shadow transition-colors cursor-pointer"
                    >
                      Ver todas las propiedades
                    </button>
                  </>
                ) : (
                  <>
                    <div className="w-16 h-16 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto shadow-inner">
                      <Building2 className="w-8 h-8" />
                    </div>
                    <h3 className="text-2xl font-black text-slate-900">No hay propiedades registradas</h3>
                    <p className="text-slate-500 text-sm">
                      {searchTerm
                        ? 'No se encontraron resultados para el filtro actual.'
                        : 'Comienza agregando tu primera propiedad al sistema para gestionar contratos, IPC y videos.'}
                    </p>
                    <button
                      onClick={() => setIsNewModalOpen(true)}
                      className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-black rounded-xl shadow-lg shadow-blue-500/25 transition-all inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Plus className="w-4 h-4 stroke-[3]" />
                      <span>➕ Agregar Primera Propiedad</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </>
        )}

      </main>

      {/* MODAL DE DETALLE DE PROPIEDAD */}
      {selectedProperty && (
        <PropertyModal
          property={selectedProperty}
          onClose={() => setSelectedProperty(null)}
          onDeleteSuccess={handlePropertyDeleted}
          onShowToast={showToast}
          onEdit={handleOpenEditProperty}
        />
      )}

      {/* MODAL DE EDICIÓN DE PROPIEDAD */}
      {isEditModalOpen && editingProperty && (
        <EditPropertyModal
          property={editingProperty}
          isOpen={isEditModalOpen}
          onClose={() => {
            setIsEditModalOpen(false);
            setEditingProperty(null);
          }}
          onSuccess={handlePropertyUpdated}
          onShowToast={showToast}
        />
      )}

      {/* MODAL DE REGISTRO NUEVA PROPIEDAD */}
      {isNewModalOpen && (
        <NewPropertyModal
          isOpen={isNewModalOpen}
          onClose={() => setIsNewModalOpen(false)}
          onSuccess={handlePropertyCreated}
          onShowToast={showToast}
        />
      )}

      {/* MODAL DE VINCULACIÓN DE HOJA DE CÁLCULO */}
      {isSpreadsheetModalOpen && (
        <SpreadsheetModal
          isOpen={isSpreadsheetModalOpen}
          onClose={() => setIsSpreadsheetModalOpen(false)}
          onSuccess={(res) => setSpreadsheet(res)}
          onShowToast={showToast}
          currentPath={spreadsheet?.ruta || ''}
        />
      )}

      {/* NOTIFICACIONES TOAST */}
      <Toast toast={toast} onClose={() => setToast(null)} />

    </div>
  );
}
