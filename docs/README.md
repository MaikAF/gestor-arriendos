# Gestor Inmobiliario de Arriendos

Aplicación de escritorio para Windows que ayuda a administrar el arriendo de casas y departamentos: contratos, reajustes IPC, pagos mensuales, arrendatarios y documentos, todo en un solo lugar.

Funciona **por completo en tu PC**: no necesita internet, cuentas ni servicios externos, y tus datos nunca salen de tu equipo.

**Licencia:** [MIT](../LICENSE) · **Versión actual:** 1.0.0 · **Sistema:** Windows 10 u 11

---

## Contenido

1. [Qué puedes hacer](#1-qué-puedes-hacer)
2. [Instalación](#2-instalación)
3. [Guía de uso](#3-guía-de-uso)
4. [Uso diario: abrir, cerrar, actualizar y desinstalar](#4-uso-diario-abrir-cerrar-actualizar-y-desinstalar)
5. [Tus datos y cómo respaldarlos](#5-tus-datos-y-cómo-respaldarlos)
6. [Solución de problemas](#6-solución-de-problemas)
7. [Para desarrolladores](#7-para-desarrolladores)
8. [Licencia](#8-licencia)

---

## 1. Qué puedes hacer

- **Fichas de propiedades:** nombre, monto del arriendo, fechas de inicio y término del contrato, y fecha del último reajuste IPC.
- **Semáforo de alertas:** avisa cuando un contrato está por vencer o cuando corresponde reajustar el IPC.
- **Arrendatarios:** nombre, teléfono y correo de cada arrendatario, con enlaces para llamar o escribir.
- **Pagos mensuales:** aviso cuando se acerca el día de cobro, contador de meses de atraso y botón **"Renta pagada"**.
- **Documentos:** foto de portada y contrato en PDF de cada propiedad.
- **Carpeta multimedia:** vincula una carpeta de tu PC (videos y evidencias) y ábrela con un clic.
- **Planilla Excel/CSV:** vincula tu planilla, mírala dentro de la app y ábrela en Excel.
- **Métricas:** total de propiedades, cuántas requieren atención y recaudación mensual estimada.

---

## 2. Instalación

No necesitas instalar nada más: el instalador trae todo lo necesario.

### 2.1 Descargar el instalador

Descarga **`GestorInmobiliario-Setup-1.0.0.exe`** desde la sección **Releases** de este repositorio (columna derecha en GitHub → *Releases* → *Assets*).

> ¿No hay un instalador publicado? Puedes generarlo tú mismo desde el código: ver [7.7 Generar el instalador](#77-generar-el-instalador).

### 2.2 Instalar

1. Haz doble clic en `GestorInmobiliario-Setup-1.0.0.exe`.
2. **Si Windows muestra "Windows protegió su PC":** pulsa **Más información** y luego **Ejecutar de todas formas**. Aparece porque el instalador no tiene firma digital, que es un certificado de pago. Es normal en programas pequeños.
3. En el asistente:
   - deja marcada la opción **"Crear un acceso directo en el escritorio"**;
   - pulsa **Siguiente** y luego **Instalar**.

   No pide contraseña de administrador.
4. Al terminar, deja marcada **"Abrir Gestor Inmobiliario"** y pulsa **Finalizar**.

Listo: la aplicación se abre en una pestaña de tu navegador (Edge, Chrome o Firefox).

**Qué quedó instalado:**
- **Accesos directos:** **Gestor Inmobiliario** en el Escritorio y en el menú Inicio.
- **El programa:** en `%LOCALAPPDATA%\Programs\Gestor Inmobiliario`.
- **Tus datos:** en `%LOCALAPPDATA%\GestorInmobiliario`, en una carpeta aparte (ver la [sección 5](#5-tus-datos-y-cómo-respaldarlos)).

### 2.3 Primeros pasos

1. **Crea tu primera propiedad** con **➕ Nueva Propiedad**. Completa el nombre, el monto, las fechas, el arrendatario y el día de pago ([3.1](#31-crear-una-propiedad)).
2. **Indica cuántos meses debe hoy** en "Estado de pago": 0 si está al día. Desde ahí, la app lleva la cuenta sola ([Control de atraso](#control-de-atraso-y-botón-renta-pagada)).
3. **(Opcional) Vincula tu planilla Excel** con **Vincular Hoja de Cálculo** ([3.5](#35-vincular-la-planilla-excelcsv)).
4. Cada vez que te paguen, pulsa **"Renta pagada"** en la tarjeta de la propiedad.

---

## 3. Guía de uso

### 3.1 Crear una propiedad

1. Haz clic en **➕ Nueva Propiedad**, en la barra superior.
2. Completa el nombre de la propiedad, el monto mensual del arriendo y las tres fechas: inicio, término del contrato y último reajuste IPC. Escribe las fechas como **dd/mm/aaaa** (las barras se agregan solas) o elígelas con el botón 📅. Si la fecha no existe, por ejemplo 31/04, el campo se marca en rojo como "Fecha inválida".
3. En la sección **👤 Arrendatario**, escribe el **nombre del arrendatario**, que es obligatorio. El **teléfono** (por ejemplo `+56 9 1234 5678`) y el **correo** son opcionales.
4. (Opcional) En el campo de carpeta, pulsa **📂 Examinar…** y elige en la ventana de Windows la carpeta de videos o evidencias. Si el campo está vacío, la ventana se abre en el Escritorio. Si no ves esa ventana, puede estar detrás del navegador: búscala en la barra de tareas. También puedes escribir o pegar la ruta a mano, por ejemplo `C:\Videos_Propiedades\Depto 1`.
5. (Opcional) Usa **Subir imagen** para la portada (JPG, PNG o WEBP) y **Subir contrato** para el PDF.
6. Indica el **Día de Pago (1–31)**, el día del mes en que se cobra el arriendo, que es obligatorio. Si un mes no tiene ese día (por ejemplo el 31 en febrero), se usa el último día del mes.
7. Haz clic en **Guardar Propiedad**. La tarjeta aparecerá en el listado con su semáforo.

### 3.2 Ver el detalle de una propiedad

Haz clic en una tarjeta para abrir su ficha. Ahí verás:

- Las fechas de inicio, término y último reajuste IPC, y el monto.
- El bloque **💰 Pago mensual**, con el día de cobro, la fecha del próximo cobro y el aviso, si corresponde.
- El bloque **👤 Arrendatario**, con el nombre, el teléfono y el correo. El teléfono y el correo son enlaces: al hacer clic se abre la app de llamadas o de correo. Las propiedades creadas antes de esta versión muestran "Sin registrar".
- La **foto de portada** y la **vista previa del contrato**, que puedes abrir con **Abrir en nueva pestaña**.
- El botón **📁 Abrir Carpeta de Videos en PC**, que abre la carpeta vinculada en el Explorador de Windows.

### 3.3 Editar una propiedad

1. En la ficha, haz clic en **Editar Datos**.
2. Modifica los campos que necesites. Si la propiedad no tenía arrendatario registrado, debes completar su nombre para poder guardar. Si vacías el teléfono o el correo, se borran. Puedes cambiar la imagen (**Cambiar Imagen**), quitar la foto (**Eliminar foto de portada**) o quitar o reemplazar el contrato.
3. Haz clic en **Guardar Cambios**.

### 3.4 Eliminar una propiedad

En la ficha, haz clic en **Eliminar Propiedad** y confirma con **Sí, Eliminar**. Se borran la propiedad, su foto y su contrato guardados en la app. La carpeta multimedia de tu PC **no** se toca.

### 3.5 Vincular la planilla Excel/CSV

1. En la pantalla principal, en la sección de la hoja de cálculo, haz clic en **Vincular Hoja de Cálculo**.
2. Elige una opción:
   - **Ruta en tu PC** (recomendada): pega la ruta completa del archivo, por ejemplo `C:\Documentos\Arriendos_2026.xlsx`. Solo se aceptan archivos `.xlsx`, `.xlsm` o `.csv`. Los cambios que hagas después en Excel se verán en la app.
   - **Subir Archivo**: sube una copia del `.xlsx`, `.xlsm` o `.csv`. La app trabaja sobre esa copia, así que los cambios que hagas al original no se reflejan.
3. La app muestra una vista previa con los encabezados y las primeras filas. Si el libro tiene varias hojas, elige cuál ver en el selector.
4. Botones disponibles:
   - **Abrir en PC**: abre el archivo en Excel o en tu programa predeterminado.
   - **Cambiar**: vincula otra ruta u otro archivo.
   - 🗑️ (papelera) → **Confirmar**: desvincula la planilla. El archivo no se borra.

### 3.6 Filtros, búsqueda y métricas

- **Pestañas de la barra superior:** **Ver Todas** o **⚠️ Requieren Atención**. Esta última muestra las propiedades con alerta roja, naranja, amarilla o urgente, y también las que tienen **meses de atraso** en la renta. El contador de la pestaña y la tarjeta "Requieren Acción" siguen el mismo criterio.
- **Búsqueda:** escribe en *"Buscar por nombre de propiedad, arrendatario o estado..."* para filtrar mientras escribes. También busca en el estado de pago: por ejemplo, "atraso" muestra las propiedades atrasadas.
- **Métricas** (parte superior): *Total Propiedades*, *Estado de Alertas* y *Recaudación Mensual Estimada*.
- El botón de **refrescar** de la barra superior recarga el listado.

#### Aviso de día de pago

Cuando faltan **5 días o menos** para el día de cobro, la tarjeta muestra un aviso 💰 en ámbar ("El pago vence en 3 días.", "El pago vence mañana.") o en rojo el mismo día ("Hoy es día de pago."). Si no hay aviso, la tarjeta muestra "Cobro: día N". Este aviso **no cambia el color del semáforo**. Si la propiedad está pagada por adelantado, el aviso no aparece.

#### Control de atraso y botón "Renta pagada"

Cada propiedad lleva la cuenta de cuántas rentas debe:
- **Al crearla**, indicas en "Estado de pago" cuántos meses debe hoy: **0** si está al día, o un número negativo si pagó por adelantado. Los botones − y + y el atajo "Está al día" ayudan, y debajo se ve en vivo lo que significa (🟢 Al día, 🔴 3 meses de atraso, 🔵 1 mes pagado por adelantado).
- **El atraso sube solo:** el día siguiente al día de pago, si ese mes no se registró el pago, el contador suma 1.
- **Cuando te paguen,** presiona **"Renta pagada"** en la tarjeta. El contador baja en 1, la tarjeta destella en verde y sale un aviso con el botón **"Deshacer"**, disponible por 8 segundos, por si fue un toque accidental.
- **Si te pagan varios meses juntos** o necesitas corregir algo, **edita la propiedad** y cambia el número de meses de atraso.
- **Las propiedades creadas antes de esta función** muestran "Sin registrar" y su botón está desactivado hasta que indiques el atraso en Editar.

La app **no lee ni escribe** la planilla Excel para esto: la planilla sigue sirviendo solo para consultarla.

### 3.7 Significado del semáforo

El color se calcula cada vez que se carga el listado. Si una propiedad cumple varias condiciones, se muestra la de mayor prioridad (de arriba hacia abajo):

| Prioridad | Color | Cuándo aparece | Ejemplo de mensaje |
|-----------|-------|----------------|--------------------|
| 1 | 🔴 **Rojo** (urgente) | El contrato ya venció o vence en **7 días o menos**. | "Contrato vence en 5 días." |
| 2 | 🟡 **Amarillo** | El contrato vence en **30 días o menos**. | "Contrato vence en 20 días." |
| 3 | 🟠 **Naranja** | Pasaron **12 meses o más** desde el último reajuste IPC. | "Han transcurrido 13 meses desde la última actualización de IPC." |
| 4 | 🟢 **Verde** | Contrato e IPC al día. | "Contrato e IPC al día." |

Después de reajustar el IPC, edita la propiedad y actualiza la fecha del **último reajuste IPC** para que la alerta naranja desaparezca.

---

## 4. Uso diario: abrir, cerrar, actualizar y desinstalar

| Quiero… | Cómo |
|---|---|
| **Abrir** la app | Doble clic en **Gestor Inmobiliario** (Escritorio o menú Inicio). Si ya estaba abierta, se abre otra pestaña de la misma app. |
| **Cerrar** la app | Cierra la pestaña del navegador. El programa sigue unos 2 o 3 minutos en segundo plano y luego se apaga solo. Si la vuelves a abrir antes, todo sigue igual. |
| **Actualizar** a una versión nueva | Descarga el `Setup.exe` nuevo e instálalo encima, sin desinstalar antes. Tus datos se conservan. |
| **Desinstalar** | *Configuración → Aplicaciones → Gestor Inmobiliario → Desinstalar*, o **Desinstalar Gestor Inmobiliario** en el menú Inicio. **Tus datos no se borran** (ver la sección 5). |

> **Si el PC se suspende** con la app abierta, al volver la pestaña puede mostrar "No se pudo conectar con el servidor". Abre la app otra vez desde el acceso directo.

---

## 5. Tus datos y cómo respaldarlos

Todo se guarda en tu PC, en la carpeta **`%LOCALAPPDATA%\GestorInmobiliario`**. Para abrirla, escribe esa ruta en la barra de direcciones del Explorador de Windows o en *Win + R*.

| Qué | Dónde (dentro de esa carpeta) |
|-----|-------|
| Propiedades, arrendatarios y configuración | `arriendos.db` (base de datos SQLite que se crea sola) |
| Fotos de portada | `uploads\portadas\` |
| Contratos PDF | `uploads\contratos\` |
| Planillas subidas | `uploads\planillas\` |
| Registro del programa (útil si algo falla) | `gestor.log` |

La carpeta multimedia y la planilla vinculada por ruta **no se copian**: la app solo guarda su ubicación.

**Respaldo:** cada cierto tiempo, cierra la app (cierra la pestaña y espera unos 3 minutos) y copia la carpeta `GestorInmobiliario` completa a un pendrive, un disco externo o la nube. Para restaurarla, cópiala de vuelta al mismo lugar con la app cerrada.

**Borrar todo:** después de desinstalar, elimina la carpeta `%LOCALAPPDATA%\GestorInmobiliario`. No se puede deshacer, así que haz antes un respaldo si quieres conservar algo.

---

## 6. Solución de problemas

**Windows muestra "Windows protegió su PC" al instalar**
Pulsa **Más información → Ejecutar de todas formas** (ver [2.2](#22-instalar)).

**El antivirus bloquea o pone en cuarentena el programa**
Algunos antivirus desconfían de programas sin firma digital. Si descargaste el instalador de la sección *Releases* de este repositorio, restaura el archivo desde la cuarentena del antivirus y agrégalo como excepción.

**Hago doble clic en el acceso directo y no se abre nada**
Espera unos segundos: la primera vez tarda un poco más. Si no aparece, abre el **Administrador de tareas** y finaliza los procesos **GestorInmobiliario** que haya. Después vuelve a intentarlo. Si sigue sin abrir, revisa las últimas líneas de `%LOCALAPPDATA%\GestorInmobiliario\gestor.log`.

**La pestaña dice "No se pudo conectar con el servidor"**
El programa se cerró, por ejemplo porque la pestaña quedó inactiva o el PC se suspendió. Ábrelo de nuevo desde el acceso directo.

**La ventana de "Examinar…" no aparece**
Puede estar detrás del navegador: búscala en la barra de tareas.

**El botón para abrir la carpeta de videos da error**
La ruta guardada no existe o cambió. Edita la propiedad y corrige la ruta.

**"Abrir en PC" de la planilla no hace nada**
Necesitas Microsoft Excel u otro programa asociado a `.xlsx`/`.csv`.

---

## 7. Para desarrolladores

Esta sección es para quien quiera modificar el código o generar el instalador. Para usar la app, basta con la [sección 2](#2-instalación).

### 7.1 Cómo está hecha y requisitos

- **Backend:** FastAPI + SQLAlchemy + SQLite (`backend/`).
- **Frontend:** React + Vite + Tailwind (`frontend/`).
- **Versión instalada:** `GestorInmobiliario.exe` (PyInstaller) ejecuta `backend/lanzador.py`. Elige un puerto libre, sirve la API y el frontend compilado en `http://127.0.0.1:<puerto>/`, abre el navegador y se apaga cuando la pestaña deja de enviar latidos.
- **En desarrollo:** backend en el puerto 8000 y frontend en el 3000, con los datos en `backend/`.

Para trabajar con el código necesitas:
- **Windows** 10 u 11.
- **Python 3.12**, con el lanzador `py` (viene con el instalador oficial de python.org).
- **Node.js LTS**, que incluye `npm`.
- **Git**, opcional.

Documentación técnica (arquitectura, endpoints, modelo de datos y flujos): [`software_analisis.md`](software_analisis.md).

### 7.2 Obtener el código

```powershell
git clone <url-del-repositorio> gestor-arriendos
cd gestor-arriendos
```

Si descargaste un `.zip`, descomprímelo y abre PowerShell dentro de la carpeta `gestor-arriendos`.

### 7.3 Instalar las dependencias: `install.bat`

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

### 7.4 (Opcional) Variables de entorno del frontend

Si no existe `frontend\.env`, créalo a partir del ejemplo:

```powershell
if (-not (Test-Path frontend\.env)) { Copy-Item frontend\.env.example frontend\.env }
```

Debe contener `VITE_API_URL=http://localhost:8000`. Si no existe, el frontend usa esa misma dirección por defecto.

### 7.5 (Opcional) Acceso directo de desarrollo

```powershell
powershell -ExecutionPolicy Bypass -File .\create-shortcut.ps1
```

Así se crea el acceso directo **"Gestor Inmobiliario"** (apunta a `start-app.bat`) en el escritorio y en la raíz del proyecto. Si también tienes instalada la versión del `Setup.exe`, los dos accesos directos tienen el mismo nombre y el último que se cree reemplaza al otro. El script usa la carpeta donde está guardado, así que funciona sin cambios aunque el proyecto esté en otra ruta. El `.lnk` no se versiona en git, porque cada PC genera el suyo.

### 7.6 Iniciar en modo desarrollo

Haz doble clic en el acceso directo **Gestor Inmobiliario** o en `start-app.bat`, en la raíz del proyecto. El lanzador:

1. Revisa si el backend (puerto 8000) y el frontend (puerto 3000) ya están corriendo.
2. Inicia, en ventanas minimizadas, los que falten.
3. Abre `http://localhost:3000` en tu navegador.

La primera vez el frontend puede tardar unos segundos. Si la página no carga, espera un momento y recárgala con F5.

**Detener:** cierra las ventanas de consola del backend y del frontend; con `start-app.bat` están minimizadas en la barra de tareas. También puedes pulsar `Ctrl+C` en cada una.

#### Otros scripts

| Script | Qué hace |
|--------|----------|
| `start-all.bat` | Abre dos consolas, una para el backend y otra para el frontend. No abre el navegador. |
| `start-backend.bat` | Solo el backend: activa `backend\venv` y levanta la API en el puerto 8000. Si no encuentra el venv, avisa que hay que ejecutar `install.bat`. |
| `start-backend-dev.bat` | Igual que el anterior, pero con `--reload`: reinicia la API al guardar cambios en el código. Solo para desarrollo. |
| `start-frontend.bat` | Solo el frontend: ejecuta `npm run dev` en el puerto 3000. Si no encuentra `frontend\node_modules`, avisa que hay que ejecutar `install.bat`. |
| `build.bat` | Genera el instalador (ver [7.7](#77-generar-el-instalador)). |

### 7.7 Generar el instalador

Requisitos, una sola vez: haber ejecutado `install.bat`, e instalar Inno Setup 6 con `winget install JRSoftware.InnoSetup`.

Haz doble clic en **`build.bat`**. El script:
1. instala PyInstaller en `backend\venv` (`backend\requirements-build.txt`);
2. compila el frontend (`npm run build` → `frontend\dist`);
3. empaqueta la app en modo carpeta con PyInstaller (`packaging\gestor.spec` → `packaging\dist\GestorInmobiliario\`);
4. genera `THIRD_PARTY_LICENSES.txt` con las licencias de los componentes incluidos (`packaging\licencias_terceros.py`);
5. genera el instalador con Inno Setup (`packaging\instalador.iss` → `packaging\Output\GestorInmobiliario-Setup-<versión>.exe`).

**Versión nueva:** cambia `#define AppVersion` en `packaging\instalador.iss`. **No cambies el `AppId`:** gracias a él, el instalador nuevo reemplaza al anterior y conserva los datos. Publica el `.exe` generado como *asset* de un *Release* de GitHub.

**Probar sin instalar:** ejecuta `packaging\dist\GestorInmobiliario\GestorInmobiliario.exe`. Si antes defines la variable `GESTOR_DATA_DIR` con una carpeta de prueba, no se tocan tus datos.

### 7.8 Problemas frecuentes en desarrollo

**La app muestra "No se pudo conectar con el servidor"**
El backend no está corriendo. Ejecuta `start-backend.bat` y revisa los errores en su ventana. Luego pulsa **Reintentar Conexión**.

**`start-backend.bat` dice que no encuentra el entorno virtual**
Ejecuta `install.bat` ([7.3](#73-instalar-las-dependencias-installbat)).

**`npm` o `py` no se reconocen como comando**
No están instalados o no están en el PATH. Instálalos y abre una consola nueva.

**El puerto 8000 o 3000 ya está en uso**
Averigua qué proceso lo ocupa con `netstat -ano | findstr :8000`. La última columna es el PID: ciérralo desde el Administrador de tareas. Si es una instancia anterior del Gestor, basta con usarla.

**PowerShell no deja ejecutar `create-shortcut.ps1`**
Usa `powershell -ExecutionPolicy Bypass -File .\create-shortcut.ps1`.

**En desarrollo, ¿dónde están los datos?**
En `backend\arriendos.db` y `backend\uploads\`, separados de los de la versión instalada.

---

## 8. Licencia

Este proyecto se distribuye bajo la **licencia MIT**: puedes usarlo, copiarlo, modificarlo y distribuirlo, incluso con fines comerciales, siempre que conserves el aviso de copyright y el texto de la licencia. El software se entrega "tal cual", sin garantías. Ver [`LICENSE`](../LICENSE).

Usa componentes de terceros con sus propias licencias permisivas, entre ellos FastAPI (MIT), SQLAlchemy (MIT), Uvicorn (BSD-3-Clause), Pydantic (MIT), openpyxl (MIT), Pillow (MIT-CMU), python-multipart (Apache-2.0), React (MIT), Vite (MIT), Tailwind CSS (MIT) y lucide-react (ISC). El instalador incluye además Python (PSF License) y Tcl/Tk (licencia BSD), y se genera con PyInstaller (GPL con excepción para el bootloader, que permite distribuir el programa empaquetado con cualquier licencia) e Inno Setup.

El texto completo de cada licencia de terceros está en [`THIRD_PARTY_LICENSES.txt`](../THIRD_PARTY_LICENSES.txt), que también se copia a la carpeta del programa al instalarlo. Ese archivo lo genera `packaging\licencias_terceros.py` en cada ejecución de `build.bat`.
