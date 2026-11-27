# Pendientes (hallazgos fuera de alcance)

## Seguridad (detectados en la revisión de la Tarea 1, 2026-11-26; insumo para la tarea "Análisis de seguridad")
- **Datos personales en git:** `backend/arriendos.db`, `backend/uploads/planillas/*.xlsx` (llevan un nombre real en el nombre del archivo) y `frontend/.env` están en seguimiento en git. Hay que sacarlos del índice y agregarlos a `.gitignore`. Para purgarlos del historial hace falta reescribirlo, algo irreversible que debe decidir el usuario.
- **`shell=True` con una ruta controlada por el usuario:** el respaldo de `abrir_hoja_calculo_local` en `backend/main.py:649` ejecuta `subprocess.Popen(["cmd","/c","start","",ruta], shell=True)`. La ruta viene de la BD y la escribe el usuario, así que hay riesgo de inyección de comandos.
- **Exposición en red:** uvicorn escucha en `--host 0.0.0.0` (`start-backend.bat`) y el CORS permite `allow_origins=["*"]` con `allow_credentials=True`. Cualquier equipo de la LAN, o cualquier web abierta en el navegador, puede listar, borrar o editar propiedades y disparar la apertura de carpetas y archivos. Sugerencia: usar `127.0.0.1` y aceptar como origen solo `http://localhost:3000`.
- **Validación de rutas:** `ruta_local` (hoja de cálculo) y `carpeta_videos_local` aceptan cualquier ruta del disco, y `guardar_archivo` usa la extensión que envía el cliente sin validarla para portadas y contratos.
- **Datos de prueba:** `Control_Arriendos_Ejemplo.xlsx` en la raíz. Revisar que no tenga datos reales.

## Otros
- **README duplicado:** `README.md` de la raíz aparece borrado (`D README.md`) y la documentación se movió a `docs/README.md`. Confirmar si es intencional.

## Detectados en la revisión de la Tarea 2 (2026-11-27)
- **Ruta fija en `create-shortcut.ps1`:** `$ProjectDir = "C:\dev\gestor-arriendos"` está escrita a mano, y el `Gestor Inmobiliario.lnk` en seguimiento apunta ahí. Sugerencia: calcularla con `$PSScriptRoot` y sacar el `.lnk` del repositorio.
- **Sin script de instalación:** ningún script crea `backend\venv` ni ejecuta `npm install`. Un `install.bat` simplificaría el arranque desde cero.
- **`start-backend.bat` no valida el venv:** si `backend\venv` no existe, falla con un error poco claro. Podría comprobarlo y mostrar un mensaje con la instrucción de instalación.
