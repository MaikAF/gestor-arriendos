// En producción el backend sirve el frontend: mismo origen, rutas relativas.
const API_BASE_URL = import.meta.env.PROD ? '' : (import.meta.env.VITE_API_URL || 'http://localhost:8000');

/**
 * Obtiene la lista completa de propiedades con su estado de alerta calculado.
 */
export async function fetchPropiedades() {
  const response = await fetch(`${API_BASE_URL}/api/propiedades`);
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Error al obtener propiedades (HTTP ${response.status})`);
  }
  return response.json();
}

/**
 * Crea una nueva propiedad enviando un FormData (incluyendo archivos de portada y contrato).
 * @param {FormData} formData
 */
export async function createPropiedad(formData) {
  const response = await fetch(`${API_BASE_URL}/api/propiedades`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Error al guardar la propiedad (HTTP ${response.status})`);
  }
  return response.json();
}

/**
 * Elimina una propiedad por ID junto con sus archivos adjuntos.
 * @param {number|string} id
 */
export async function deletePropiedad(id) {
  const response = await fetch(`${API_BASE_URL}/api/propiedades/${id}`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Error al eliminar la propiedad (HTTP ${response.status})`);
  }
  return response.json();
}

/**
 * Solicita al backend abrir la carpeta nativa en el explorador de Windows.
 * @param {number|string} id
 */
export async function openLocalFolder(id) {
  const response = await fetch(`${API_BASE_URL}/api/propiedades/${id}/abrir-carpeta`, {
    method: 'POST',
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `No se pudo abrir la carpeta en el PC (HTTP ${response.status})`);
  }
  return response.json();
}

/**
 * Genera la URL completa para un archivo cargado en el backend (/uploads/...)
 * @param {string|null} relativePath
 */
export function getMediaUrl(relativePath) {
  if (!relativePath) return null;
  if (relativePath.startsWith('http://') || relativePath.startsWith('https://')) {
    return relativePath;
  }
  const cleanPath = relativePath.startsWith('/') ? relativePath.slice(1) : relativePath;
  return `${API_BASE_URL}/uploads/${cleanPath}`;
}

/**
 * Actualiza una propiedad existente mediante FormData.
 * @param {number|string} id
 * @param {FormData} formData
 */
export async function updatePropiedad(id, formData) {
  const response = await fetch(`${API_BASE_URL}/api/propiedades/${id}`, {
    method: 'PUT',
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Error al actualizar la propiedad (HTTP ${response.status})`);
  }
  return response.json();
}

/**
 * Obtiene la información y vista previa de la hoja de cálculo configurada.
 * @param {string|null} sheetName
 */
export async function fetchHojaCalculo(sheetName = null) {
  const url = sheetName
    ? `${API_BASE_URL}/api/hoja-calculo?hoja=${encodeURIComponent(sheetName)}`
    : `${API_BASE_URL}/api/hoja-calculo`;
  const response = await fetch(url);
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Error al consultar la hoja de cálculo (HTTP ${response.status})`);
  }
  return response.json();
}

/**
 * Guarda o actualiza la vinculación de la hoja de cálculo (por ruta o archivo).
 * @param {FormData} formData
 */
export async function saveHojaCalculo(formData) {
  const response = await fetch(`${API_BASE_URL}/api/hoja-calculo`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Error al guardar la hoja de cálculo (HTTP ${response.status})`);
  }
  return response.json();
}

/**
 * Registra un pago para una propiedad, avanzando o retrocediendo el estado de pagado_hasta.
 * @param {number|string} id - ID de la propiedad
 * @param {number} cantidad - 1 para registrar pago (avanza 1 mes), -1 para deshacer (retrocede 1 mes)
 */
export async function registrarPago(id, cantidad = 1) {
  const datos = new FormData();
  datos.append('cantidad', String(cantidad));
  const response = await fetch(`${API_BASE_URL}/api/propiedades/${id}/registrar-pago`, {
    method: 'POST',
    body: datos,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Error al registrar pago (HTTP ${response.status})`);
  }
  return response.json();
}

/**
 * Desvincula la hoja de cálculo configurada.
 */
export async function deleteHojaCalculo() {
  const response = await fetch(`${API_BASE_URL}/api/hoja-calculo`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Error al desvincular la hoja de cálculo (HTTP ${response.status})`);
  }
  return response.json();
}

/**
 * Solicita al backend abrir la hoja de cálculo con la aplicación predeterminada de Windows (Excel).
 */
export async function openHojaCalculo() {
  const response = await fetch(`${API_BASE_URL}/api/hoja-calculo/abrir`, {
    method: 'POST',
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `No se pudo abrir la hoja de cálculo en el PC (HTTP ${response.status})`);
  }
  return response.json();
}


/**
 * Solicita al backend abrir el selector de carpeta multimedia.
 * @param {string} rutaInicial - Ruta inicial opcional para el selector
 * @returns {Promise<string|null>} - Ruta seleccionada o null si se cancela
 */
export async function seleccionarCarpeta(rutaInicial = '') {
  const formData = new FormData();
  formData.append('ruta_inicial', rutaInicial || '');

  const response = await fetch(`${API_BASE_URL}/api/seleccionar-carpeta`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Error al seleccionar la carpeta (HTTP ${response.status})`);
  }

  const data = await response.json();
  return data.ruta;
}

/** Avisa al servidor que la pestaña sigue abierta. Nunca lanza errores. */
export async function enviarLatido() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/latido`, { method: 'POST' });
    return response.ok;
  } catch {
    return false;
  }
}
