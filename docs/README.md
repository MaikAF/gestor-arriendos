# Gestor Inmobiliario de Arriendos

Aplicación local para Windows que gestiona el arriendo de casas y departamentos.

---

## 1. Qué es

El Gestor de Arriendos se usa desde el navegador y funciona por completo en tu PC, sin servicios externos. Permite:

- Registrar **fichas de propiedades**: nombre, monto del arriendo, fechas de inicio y término del contrato, y fecha del último reajuste IPC.
- Ver un **semáforo de alertas** que avisa cuando un contrato está por vencer o cuando corresponde reajustar el IPC.
- Adjuntar una **foto de portada** y el **contrato en PDF** de cada propiedad.
- Vincular una **carpeta multimedia local** (videos y evidencias) y abrirla en el Explorador de Windows con un clic.
- Vincular una **planilla Excel/CSV**, ver una vista previa dentro de la app y abrirla en Excel.
- Ver **métricas**: total de propiedades, estado de las alertas y recaudación mensual estimada.

Técnicamente tiene dos partes que deben estar corriendo a la vez: el **backend** (FastAPI + SQLite, puerto 8000) y el **frontend** (React + Vite, puerto 3000).

## 2. Requisitos

- **Windows** 10 u 11.
- **Python 3.10 o superior**, porque Pillow 12 lo exige; se probó con 3.12. Al instalarlo, marca *"Add Python to PATH"*.
- **Node.js LTS**, que incluye `npm`.
- **Git** (opcional, para clonar el repositorio).
- Un navegador actual: Chrome, Edge o Firefox.
- **Microsoft Excel** u otro programa asociado a `.xlsx` (opcional, para abrir la planilla).

Para comprobar las instalaciones, abre PowerShell y ejecuta:

```powershell
python --version
node --version
npm --version
```

## 3. Instalación desde cero

Haz estos pasos **una sola vez**. Todos los comandos se ejecutan en PowerShell.

### 3.1 Obtener el proyecto

```powershell
git clone <url-del-repositorio> gestor-arriendos
cd gestor-arriendos
```

Si descargaste un `.zip`, descomprímelo y abre PowerShell dentro de la carpeta `gestor-arriendos`.

### 3.2 Instalar las dependencias: `install.bat`

Haz doble clic en **`install.bat`**, en la raíz del proyecto, o ejecútalo desde PowerShell:

```powershell
.\install.bat
```

El script:
1. Comprueba que esté instalado **Python 3.12** (`py -3.12`) y, si falta, indica dónde descargarlo.
2. Crea el entorno virtual en `backend\venv`, o lo reutiliza si ya existe.
3. Instala las dependencias del backend (`backend\requirements.txt`).
4. Comprueba que esté instalado **Node.js** (`npm`) y, si falta, indica dónde descargarlo.
5. Instala las dependencias del frontend (`npm install`).

Termina con "Instalacion completa". Si un paso falla, se detiene y lo dice (`Error en el paso: ...`). Puedes volver a ejecutarlo sin problemas, por ejemplo después de actualizar el proyecto.

<details>
<summary>Instalación manual (sin <code>install.bat</code>)</summary>

El entorno virtual **debe quedar dentro de `backend\venv`**, porque los scripts de arranque lo buscan ahí.

```powershell
py -3.12 -m venv backend\venv
.\backend\venv\Scripts\python.exe -m pip install -r backend\requirements.txt
cd frontend
npm install
cd ..
```
</details>

### 3.3 (Opcional) Variables de entorno del frontend

Si no existe `frontend\.env`, créalo a partir del ejemplo:

```powershell
if (-not (Test-Path frontend\.env)) { Copy-Item frontend\.env.example frontend\.env }
```

Debe contener `VITE_API_URL=http://localhost:8000`. Si no existe, el frontend usa esa misma dirección por defecto.

### 3.4 (Opcional) Acceso directo en el escritorio

```powershell
powershell -ExecutionPolicy Bypass -File .\create-shortcut.ps1
```

Así se crea el acceso directo **"Gestor Inmobiliario"** en el escritorio y en la raíz del proyecto. El script usa la carpeta donde está guardado, así que funciona sin cambios aunque el proyecto esté en otra ruta. El `.lnk` no se versiona en git, porque cada PC genera el suyo.

---

## 4. Cómo iniciar

### Opción recomendada: acceso directo o `start-app.bat`

Haz doble clic en el acceso directo **Gestor Inmobiliario** o en `start-app.bat`, en la raíz del proyecto. El lanzador:

1. Revisa si el backend (puerto 8000) y el frontend (puerto 3000) ya están corriendo.
2. Inicia, en ventanas minimizadas, los que falten.
3. Abre `http://localhost:3000` en tu navegador.

La primera vez el frontend puede tardar unos segundos. Si la página no carga, espera un momento y recárgala con F5.

### Otras opciones

| Script | Qué hace |
|--------|----------|
| `start-all.bat` | Abre dos consolas, una para el backend y otra para el frontend. No abre el navegador. |
| `start-backend.bat` | Solo el backend: activa `backend\venv` y levanta la API en el puerto 8000. Si no encuentra el venv, avisa que hay que ejecutar `install.bat`. |
| `start-backend-dev.bat` | Igual que el anterior, pero con `--reload`: reinicia la API al guardar cambios en el código. Solo para desarrollo. |
| `start-frontend.bat` | Solo el frontend: ejecuta `npm run dev` en el puerto 3000. Si no encuentra `frontend\node_modules`, avisa que hay que ejecutar `install.bat`. |

### Direcciones

- **Aplicación:** <http://localhost:3000>
- **Documentación de la API** (opcional, para usuarios avanzados): <http://localhost:8000/docs>

Por seguridad, la app **solo funciona desde este PC**: el backend no acepta conexiones de otros equipos de la red ni peticiones de otras páginas web. Entra siempre por `localhost` o `127.0.0.1`, no por la IP del PC.

### Detener la aplicación

Cierra las ventanas de consola **"Backend - Gestor Inmobiliario"** y la del frontend. Si usaste `start-app.bat`, están minimizadas en la barra de tareas. También puedes pulsar `Ctrl+C` dentro de cada una.

---

## 5. Guía de uso

### 5.1 Crear una propiedad

1. Haz clic en **➕ Nueva Propiedad**, en la barra superior.
2. Completa el nombre de la propiedad, el monto mensual del arriendo y las tres fechas: inicio, término del contrato y último reajuste IPC. Escribe las fechas como **dd/mm/aaaa** (las barras se agregan solas) o elígelas con el botón 📅. Si la fecha no existe, por ejemplo 31/04, el campo se marca en rojo como "Fecha inválida".
3. En la sección **👤 Arrendatario**, escribe el **nombre del arrendatario**, que es obligatorio. El **teléfono** (por ejemplo `+56 9 1234 5678`) y el **correo** son opcionales.
4. (Opcional) En el campo de carpeta, pulsa **📂 Examinar…** y elige en la ventana de Windows la carpeta de videos o evidencias. Si el campo está vacío, la ventana se abre en el Escritorio. Esa ventana a veces se abre detrás del navegador: si no la ves, búscala en la barra de tareas. También puedes escribir o pegar la ruta a mano, por ejemplo `C:\Videos_Propiedades\Depto 1`.
5. (Opcional) Usa **Subir imagen** para la portada (JPG, PNG o WEBP) y **Subir contrato** para el PDF.
6. Indica el **Día de Pago (1–31)**, el día del mes en que se cobra el arriendo, que es obligatorio. Si un mes no tiene ese día (por ejemplo el 31 en febrero), se usa el último día del mes.
7. Haz clic en **Guardar Propiedad**. La tarjeta aparecerá en el listado con su semáforo.

### 5.2 Ver el detalle de una propiedad

Haz clic en una tarjeta para abrir su ficha. Ahí verás:

- Las fechas de inicio, término y último reajuste IPC, y el monto.
- El bloque **💰 Pago mensual**, con el día de cobro, la fecha del próximo cobro y el aviso, si corresponde.
- El bloque **👤 Arrendatario**, con el nombre, el teléfono y el correo. El teléfono y el correo son enlaces: al hacer clic se abre la app de llamadas o de correo. Las propiedades creadas antes de esta versión muestran "Sin registrar".
- La **foto de portada** y la **vista previa del contrato**, que puedes abrir con **Abrir en nueva pestaña**.
- El botón **📁 Abrir Carpeta de Videos en PC**, que abre la carpeta vinculada en el Explorador de Windows.

### 5.3 Editar una propiedad

1. En la ficha, haz clic en **Editar Datos**.
2. Modifica los campos que necesites. Si la propiedad no tenía arrendatario registrado, debes completar su nombre para poder guardar. Si vacías el teléfono o el correo, se borran. Puedes cambiar la imagen (**Cambiar Imagen**), quitar la foto (**Eliminar foto de portada**) o quitar o reemplazar el contrato.
3. Haz clic en **Guardar Cambios**.

### 5.4 Eliminar una propiedad

En la ficha, haz clic en **Eliminar Propiedad** y confirma con **Sí, Eliminar**. Se borran la propiedad, su foto y su contrato guardados en la app. La carpeta multimedia de tu PC **no** se toca.

### 5.5 Vincular la planilla Excel/CSV

1. En la pantalla principal, en la sección de la hoja de cálculo, haz clic en **Vincular Hoja de Cálculo**.
2. Elige una opción:
   - **Ruta en tu PC** (recomendada): pega la ruta completa del archivo, por ejemplo `C:\Documentos\Arriendos_2026.xlsx`. Solo se aceptan archivos `.xlsx`, `.xlsm` o `.csv`. Los cambios que hagas después en Excel se verán en la app.
   - **Subir Archivo**: sube una copia del `.xlsx`, `.xlsm` o `.csv`. La app trabaja sobre esa copia, así que los cambios que hagas al original no se reflejan.
3. La app muestra una vista previa con los encabezados y las primeras filas. Si el libro tiene varias hojas, elige cuál ver en el selector.
4. Botones disponibles:
   - **Abrir en PC**: abre el archivo en Excel o en tu programa predeterminado.
   - **Cambiar**: vincula otra ruta u otro archivo.
   - 🗑️ (papelera) → **Confirmar**: desvincula la planilla. El archivo no se borra.

### 5.6 Filtros, búsqueda y métricas

- **Pestañas de la barra superior:** **Ver Todas** o **⚠️ Requieren Atención**. Esta última muestra las propiedades con alerta roja, naranja, amarilla o urgente, y también las que tienen **meses de atraso** en la renta. El contador de la pestaña y la tarjeta "Requieren Acción" siguen el mismo criterio.
- **Búsqueda:** escribe en *"Buscar por nombre de propiedad, arrendatario o estado..."* para filtrar mientras escribes. También busca en el estado de pago: por ejemplo, "atraso" muestra las propiedades atrasadas.
- **Métricas** (parte superior): *Total Propiedades*, *Estado de Alertas* y *Recaudación Mensual Estimada*.
- El botón de **refrescar** de la barra superior recarga el listado.

### Aviso de día de pago

Cuando faltan **5 días o menos** para el día de cobro, la tarjeta muestra un aviso 💰 en ámbar ("El pago vence en 3 días.", "El pago vence mañana.") o en rojo el mismo día ("Hoy es día de pago."). Si no hay aviso, la tarjeta muestra "Cobro: día N". Este aviso **no cambia el color del semáforo**. Si la propiedad está pagada por adelantado, el aviso no aparece.

### Control de atraso y botón "Renta pagada"

Cada propiedad lleva la cuenta de cuántas rentas debe:
- **Al crearla**, indicas en "Estado de pago" cuántos meses debe hoy: **0** si está al día, o un número negativo si pagó por adelantado. Los botones − y + y el atajo "Está al día" ayudan, y debajo se ve en vivo lo que significa (🟢 Al día, 🔴 3 meses de atraso, 🔵 1 mes pagado por adelantado).
- **El atraso sube solo:** el día siguiente al día de pago, si ese mes no se registró el pago, el contador suma 1.
- **Cuando te paguen,** presiona **"Renta pagada"** en la tarjeta. El contador baja en 1, la tarjeta destella en verde y sale un aviso con el botón **"Deshacer"**, disponible por 8 segundos, por si fue un toque accidental.
- **Si te pagan varios meses juntos** o necesitas corregir algo, **edita la propiedad** y cambia el número de meses de atraso.
- **Las propiedades creadas antes de esta función** muestran "Sin registrar" y su botón está desactivado hasta que indiques el atraso en Editar.

La app **no lee ni escribe** la planilla Excel para esto: la planilla sigue sirviendo solo para consultarla.

### 5.7 Significado del semáforo

El color se calcula cada vez que se carga el listado. Si una propiedad cumple varias condiciones, se muestra la de mayor prioridad (de arriba hacia abajo):

| Prioridad | Color | Cuándo aparece | Ejemplo de mensaje |
|-----------|-------|----------------|--------------------|
| 1 | 🔴 **Rojo** (urgente) | El contrato ya venció o vence en **7 días o menos**. | "Contrato vence en 5 días." |
| 2 | 🟡 **Amarillo** | El contrato vence en **30 días o menos**. | "Contrato vence en 20 días." |
| 3 | 🟠 **Naranja** | Pasaron **12 meses o más** desde el último reajuste IPC. | "Han transcurrido 13 meses desde la última actualización de IPC." |
| 4 | 🟢 **Verde** | Contrato e IPC al día. | "Contrato e IPC al día." |

Después de reajustar el IPC, edita la propiedad y actualiza la fecha del **último reajuste IPC** para que la alerta naranja desaparezca.

---

## 6. Dónde se guardan los datos

Todo queda en tu PC, dentro de la carpeta del proyecto:

| Qué | Dónde |
|-----|-------|
| Propiedades y configuración | `backend\arriendos.db` (base de datos SQLite que se crea sola la primera vez) |
| Fotos de portada | `backend\uploads\portadas\` |
| Contratos PDF | `backend\uploads\contratos\` |
| Planillas subidas | `backend\uploads\planillas\` |

La carpeta multimedia y la planilla vinculada por ruta **no se copian**: la app solo guarda su ubicación.

**Respaldo:** copia periódicamente `backend\arriendos.db` y la carpeta `backend\uploads\` a un disco externo o a la nube. Para que el respaldo sea consistente, hazlo con la aplicación cerrada.

---

## 7. Solución de problemas

**La app muestra "No se pudo conectar con el Backend"**
El backend no está corriendo. Ejecuta `start-backend.bat` y revisa los errores en su ventana. Luego pulsa **Reintentar Conexión**.

**`start-backend.bat` dice que no encuentra `venv\Scripts\activate.bat`, o `uvicorn` no se reconoce**
No se creó el entorno virtual en `backend\venv`. Ejecuta `install.bat` (paso [3.2](#32-instalar-las-dependencias-installbat)).

**`npm` o `python` no se reconocen como comando**
No están instalados o no están en el PATH. Instálalos (ver [Requisitos](#2-requisitos)) y abre una consola nueva.

**El puerto 8000 o 3000 ya está en uso**
Averigua qué proceso lo ocupa:

```powershell
netstat -ano | findstr :8000
```

La última columna es el PID. Ciérralo desde el Administrador de tareas, o reinicia el PC. Si es una instancia anterior del Gestor, basta con usarla.

**PowerShell no deja ejecutar `create-shortcut.ps1`**
Ejecútalo con `powershell -ExecutionPolicy Bypass -File .\create-shortcut.ps1`. Así no cambias la configuración del sistema.

**El acceso directo no hace nada**
Apunta a una ruta que no existe. Regenéralo siguiendo el paso [3.4](#34-opcional-acceso-directo-en-el-escritorio).

**El botón para abrir la carpeta de videos da error**
La ruta guardada no existe o cambió. Edita la propiedad y corrige la ruta.

**El navegador no se abre solo**
Entra manualmente a <http://localhost:3000>.

---

## 8. Más información

- Documentación técnica para desarrolladores (arquitectura, endpoints, modelo de datos y flujos): [`software_analisis.md`](software_analisis.md).
- **Próximamente:** sincronización con la planilla y detección automática de pagos.
