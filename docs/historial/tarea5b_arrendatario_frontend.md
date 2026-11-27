# Ficha OpenCode — Tarea 5b: Contacto del arrendatario (frontend)

> Fichas anteriores en `docs/historial/`. La 5a (backend) ya está hecha y revisada: `docs/historial/tarea5a_arrendatario_backend.md`.
> **Modo ausente:** el usuario no está. Ante cualquier duda, elige la opción más conservadora y anótala.

## Contexto mínimo
El backend ya acepta y devuelve 3 campos nuevos en `POST /api/propiedades` y `PUT /api/propiedades/{id}`, como `Form` y en `PropiedadResponse`:
- `arrendatario_nombre`: **obligatorio** en crear y editar. Si falta o son solo espacios → 400 "El nombre del arrendatario es obligatorio.". Máximo 120 caracteres.
- `arrendatario_telefono`: opcional; vacío → `null`. Formato `^[0-9+()\-\s]{6,30}$`; si no, 400 "El teléfono del arrendatario no es válido.".
- `arrendatario_email`: opcional; vacío → `null`. Máximo 254 y `^[^@\s]+@[^@\s]+\.[^@\s]+$`; si no, 400 "El correo del arrendatario no es válido.".
- Las propiedades antiguas llegan con los 3 campos en `null`.

El frontend todavía no los muestra ni los envía. Los formularios viven en `frontend/src/components/NewPropertyModal.jsx` y `EditPropertyModal.jsx`: estado `formData`, `handleChange`, validaciones en `handleSubmit` con `setErrorMsg(...)` y armado del `FormData`. La ficha de detalle es `PropertyModal.jsx`, la tarjeta `PropertyCard.jsx` y la búsqueda está en `App.jsx` (~línea 157).

## Objetivo
Que el usuario ingrese y edite el nombre (obligatorio), el teléfono y el correo del arrendatario, y los vea en la ficha y en la tarjeta.

## Diseño
1. **Nuevo `frontend/src/utils/validaciones.js`**: `validarContacto({ nombre, telefono, email })` → devuelve `null` si todo es válido o el **mismo mensaje** que el backend (texto exacto de arriba). Usa las mismas reglas y regex, y recorta espacios.
2. **Nuevo `frontend/src/utils/validaciones.test.mjs`** con `node:test`: nombre vacío o de solo espacios, nombre de 121 caracteres, teléfono `+56 9 1234 5678` válido y `abc` inválido, correo `a@b.cl` válido y `sin-arroba` inválido, y teléfono y correo vacíos válidos. Usa **datos inventados**.
3. **`NewPropertyModal.jsx` y `EditPropertyModal.jsx`**:
   - Agrega a `formData` los campos `arrendatario_nombre`, `arrendatario_telefono` y `arrendatario_email`, con `''` como valor inicial. En Edit se precargan con `property.arrendatario_* || ''` donde hoy se precargan los otros campos.
   - Agrega una sección **"👤 Arrendatario"** después del monto o de las fechas, con el estilo de las secciones vecinas de cada modal:
     - "Nombre del Arrendatario *": `type="text"`, `maxLength={120}`, `required`, `autoComplete="off"`.
     - "Teléfono": `type="tel"`, `maxLength={30}`, placeholder `"+56 9 1234 5678"`.
     - "Correo": `type="email"`, `maxLength={254}`, placeholder `"correo@ejemplo.cl"`.
     - Usa `handleChange`, el mismo de los demás campos.
   - En `handleSubmit`, después de las validaciones existentes, llama `validarContacto(...)`; si devuelve un mensaje, `setErrorMsg(mensaje)` y `return`.
   - En el `FormData` agrega **siempre** los 3 campos recortados (`.trim()`), aunque estén vacíos: así, al editar, vaciar el teléfono o el correo los borra en el backend.
   - En Edit, si la propiedad es antigua (`!property.arrendatario_nombre`), muestra bajo el campo una nota chica en ámbar: "Esta propiedad no tiene arrendatario registrado: complétalo para poder guardar."
4. **`PropertyModal.jsx`**: agrega un bloque "👤 Arrendatario" junto a la grilla de fechas, con el mismo estilo de tarjeta:
   - Muestra el nombre o, si es `null`, "Sin registrar" en gris.
   - Muestra el teléfono como `<a href={`tel:${tel.replace(/\s/g, '')}`}>` si existe.
   - Muestra el correo como `<a href={`mailto:${email}`}>` si existe.
   - Usa íconos de `lucide-react` que ya traiga el proyecto (`User`, `Phone`, `Mail`). Los textos van como texto de React, nunca con `dangerouslySetInnerHTML`.
5. **`PropertyCard.jsx`**: si existe `arrendatario_nombre`, agrega una línea en la sección de datos con el ícono `User` y el nombre, truncado (`truncate`). Si no existe, no muestres nada.
6. **`App.jsx`**: en el filtro de búsqueda, agrega `p.arrendatario_nombre?.toLowerCase().includes(term)`. Es el único cambio permitido en `App.jsx`. Si el placeholder del buscador menciona qué busca, agrega "o arrendatario".

## Archivos permitidos
- `frontend/src/utils/validaciones.js` (nuevo) y `frontend/src/utils/validaciones.test.mjs` (nuevo).
- `frontend/src/components/NewPropertyModal.jsx`, `EditPropertyModal.jsx`, `PropertyModal.jsx` y `PropertyCard.jsx`.
- `frontend/src/App.jsx` (solo el filtro y el placeholder de búsqueda).
- La sección "Reporte (OpenCode)" de este archivo.

## Fuera de alcance
- El backend completo: ya está hecho. `package.json` y las dependencias.
- El día de pago (Tarea 6) y las demás tareas.
- Cambiar estilos, colores o componentes existentes que no sean los descritos. No toques `DateInput`, `FolderPicker` ni `formatters.js`.
- Abrir `backend/arriendos.db`, las planillas o `.env`.
- `docs/README.md` y `docs/software_analisis.md`: los actualiza Claude.

## Criterios de aceptación
### (a) Los verifica OpenCode
- [ ] `node --test src/utils/validaciones.test.mjs src/utils/formatters.test.mjs` (desde `frontend/`) pasa. Pega la salida resumida (`pass` y `fail`).
- [ ] `npm run build` (desde `frontend/`) compila sin errores. Pega las últimas ~6 líneas.
- [ ] `grep -rn "arrendatario_" src` muestra los campos en los 2 modales, en `PropertyModal`, `PropertyCard` y `App`. Pega la salida.
- [ ] `grep -rn "dangerouslySetInnerHTML" src` no encuentra nada. Pega la salida.
- [ ] `git status --short` muestra solo los archivos permitidos. Pega la salida.

### (b) Los verifican Claude y el usuario
- [ ] Claude levanta un backend temporal sobre una BD de prueba, sirve el build del frontend y confirma que el bundle trae los campos y que el flujo de la API con los mismos `FormData` funciona.
- [ ] Prueba manual del usuario: crear con y sin teléfono o correo, editar una propiedad antigua (debe pedir el nombre), ver la ficha y la tarjeta, y buscar por el nombre del arrendatario.

## Instrucciones para OpenCode
- Máximo 3 intentos por error.
- No dejar procesos largos corriendo: nada de `npm run dev`, `uvicorn` ni watchers.
- No hacer commits.
- Si te bloqueas, para y anótalo en el Reporte.
- Completa la sección "Reporte" con evidencia: salida real de comandos, "no probado" si no pudiste verificar algo, y ningún ✅ sin evidencia.
- Al terminar, **envía `worker_done`** con el informe de cambios: archivos tocados, resumen y dudas. **Incluye el dispatchId**: un `worker_done` sin él es rechazado.

## Notas de entorno (errores repetibles)
- Windows: las rutas con espacios (`C:\Users\Miguel Ignacio\...`) van siempre entre comillas.
- Al terminar, envía siempre `worker_done` **con el dispatchId**. Cerrar el turno sin enviarlo deja la Dispatch abierta.
- Lo que documentes o implementes debe coincidir con el código o con la ficha, no con lo que supones: copia los mensajes y etiquetas textualmente, con tildes. No corrijas un test para que coincida con un texto mal escrito.
- Ejecuta `npm` siempre desde `frontend/`. Si lo corres en la raíz, crea un `package-lock.json` vacío fuera de alcance.
- No modifiques código que no pide la ficha (estilos, colores, refactors). Si crees que hace falta, anótalo en el Reporte.
- En React, un `useEffect` que sincroniza props con el estado local no debe depender del estado que el usuario edita, porque pisa lo que está escribiendo.
- En los atributos JSX con comillas (`placeholder="C:\Ruta"`) la barra invertida es literal: no la dupliques.
- Si el usuario no ha probado algo en la app real, el Reporte no debe afirmar que "funciona": di qué comando lo verificó.
- Nunca importes `backend/main.py` ni ejecutes `uvicorn` contra `backend/`: la migración modificaría la BD real.

## Reporte (OpenCode)
_(pendiente)_

## Revisión (Claude)

**Veredicto:** APROBADO CON CORRECCIONES MENORES. La funcionalidad cumple la ficha.

**Proceso:** `git status --short -uall` → `git diff --stat` → diff de `App`, `PropertyCard`, `PropertyModal` y los 2 modales, y lectura de `validaciones.js` → el Reporte.

**Seguridad:**
- No hay `dangerouslySetInnerHTML`: los datos se renderizan como texto de React.
- `tel:` y `mailto:` usan valores que el backend ya validó con regex, así que no se pueden inyectar esquemas `javascript:`.
- No hay dependencias nuevas, y el backend y la BD real no se tocaron: el hash `EEB186D4…DD4A5` es el mismo.

**Diferencias entre reporte y diff:**
- **OpenCode no completó la sección "Reporte"**: quedó `_(pendiente)_`, sin evidencia de comandos.
- Tampoco envió `worker_done`: Orca lo reportó como "stopped without reporting".
- El aviso de cambio en `formatters.js` resultó ser solo una reescritura: el contenido es idéntico al de la Tarea 3 (colores `orange-500`, `formatDate` de 2 líneas).

**Correcciones de Claude:**
1. `EditPropertyModal`: el bloque "👤 Arrendatario" tenía clases contradictorias (`border border-green-100` junto a `pt-4 border-t border-slate-100`). Se dejó el estilo de tarjeta de `NewPropertyModal`.
2. Se quitaron los imports sin uso (`User`, `Phone`, `Mail`) de ambos modales.
3. `PropertyModal`: `Phone` y `Mail` se importaban sin usarse. Ahora acompañan las etiquetas "Teléfono" y "Correo", como pedía la ficha.
4. Se agregó una comprobación de que cada `<Componente>` usado en `components/*.jsx` y en `App.jsx` está importado, porque el build de Vite no lo detecta: todo OK.

**Re-ejecución de (a):** `node --test` (validaciones + formatters) **48/48** · `npm run build` ✓ · `grep dangerouslySetInnerHTML` vacío.

**Verificación integrada (b), ejecutada una vez:** backend temporal sobre una **BD de prueba** con esquema antiguo. La migración agregó las 3 columnas con respaldo. Con un script Node que arma el `FormData` igual que los modales y pasa por `validarContacto`:
- En el cliente, un nombre de solo espacios da "El nombre del arrendatario es obligatorio." y un correo `x@` da "El correo del arrendatario no es válido.".
- Crear solo con teléfono → 201, con el nombre recortado y el correo en `null`.
- Editar la propiedad antigua completando el nombre → 200. Editar vaciando el correo → 200, con el correo en `null`.
- La búsqueda de `App.jsx` encuentra la propiedad por nombre de arrendatario.
- El bundle de `dist/` contiene "Nombre del Arrendatario" y "Sin registrar".
- **No probado:** el render real en el navegador. Queda para la prueba manual.

**Pendientes:**
- Prueba manual del usuario.
- Se descartó el pendiente de la Tarea 4 sobre vaciar la carpeta al editar: era incorrecto, el backend ya guarda `None`.
