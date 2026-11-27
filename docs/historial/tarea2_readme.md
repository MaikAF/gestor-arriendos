# Archivo — Tarea 2: Redacción de docs/README.md (2026-11-27)

> Ficha archivada desde `docs/opencode_instructions.md` al empezar la Tarea 3. La versión archivada está condensada: diseño y criterios abreviados, Reporte resumido y Revisión completa.

## Ficha (resumen)
- **Objetivo:** escribir `docs/README.md` para usuarios: instalar desde cero en Windows y usar la app a fondo.
- **Secciones pedidas:** qué es, requisitos, instalación, cómo iniciar, guía de uso, dónde se guardan los datos, solución de problemas y más información.
- **Archivos permitidos:** `docs/README.md` y la sección Reporte de la ficha.
- **Criterios (a):** Markdown válido, 8 secciones, los scripts mencionados existen, el semáforo coincide con `calcular_alerta`, los puertos son correctos, no hay datos personales y `git status` está limpio fuera de lo permitido.
- **Criterios (b):** Claude contrasta el README con los scripts y componentes; el usuario lo sigue desde cero.

## Reporte (OpenCode), resumen
- Marcó todos los criterios (a) como ✅. Evidencia: `dir` de los scripts, `grep -n "color" backend/main.py` (líneas 72, 79, 90 y 97 con rojo, amarillo, naranja y verde) y `git status` con solo `docs/README.md` y `docs/opencode_instructions.md`.
- No envió `worker_done`. Orca cerró después la Dispatch como `lost`.

## Revisión (Claude)

**Veredicto:** APROBADO CON CORRECCIONES MAYORES. Claude reescribió el README.

**Diferencias entre reporte y diff:**
- El Reporte describía bien las reglas del semáforo, pero la tabla del README tenía otras: rangos de 1 a 3 meses aplicados al IPC, "rojo si pasan más de 6 meses del IPC" y "naranja" con emoji amarillo. Los ✅ no se sostenían para ese criterio.
- OpenCode no envió `worker_done`.

**Correcciones de Claude:**
1. **Bloqueante:** el venv se creaba en la raíz, pero `start-backend.bat` activa `backend\venv`.
2. Tabla del semáforo reescrita según `calcular_alerta`: rojo ≤7 días o vencido, amarillo ≤30 días, naranja con IPC ≥12 meses, verde al día; con prioridad y ejemplos de mensajes.
3. Se agregó un aviso sobre la ruta fija `C:\dev\gestor-arriendos` en `create-shortcut.ps1` y en el `.lnk`.
4. Las etiquetas de la interfaz se reemplazaron por los textos reales de los componentes.
5. Se agregaron secciones: eliminar propiedad, ruta vs. archivo subido en la planilla, selector de hojas y el error de conexión.
6. Markdown: la errata "yEither" y el `|` dentro de una tabla. El FAQ dejó de ser tabla.
7. `-ExecutionPolicy Bypass` puntual en lugar de `Set-ExecutionPolicy RemoteSigned`.
8. Python 3.10 o superior, por Pillow 12.3.0.
9. `.env` se copia solo si no existe.

**Verificación integrada (b):** venv temporal con Python 3.12.0 → `pip install --dry-run -r backend/requirements.txt` → código de salida 0. Node v26.12.1 y npm 11.20.0. Markdown con 14 cercas balanceadas y sin datos personales.

**Pendientes:** prueba manual del usuario y hallazgos anotados en `docs/pendientes.md`.
