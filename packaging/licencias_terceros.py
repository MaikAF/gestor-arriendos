"""Genera THIRD_PARTY_LICENSES.txt con las licencias de lo que va dentro del instalador.

Uso (lo llama build.bat, con el Python de backend\\venv):
    backend\\venv\\Scripts\\python.exe packaging\\licencias_terceros.py

Recorre, sin dependencias externas:
- Python (sys.base_prefix/LICENSE.txt) y Tcl/Tk (license.terms), que PyInstaller copia al ejecutable.
- Los paquetes de backend/requirements.txt y sus dependencias (importlib.metadata).
- Las dependencias de producción del frontend (frontend/package.json, recorriendo node_modules).
No incluye herramientas de build (PyInstaller, Vite, Tailwind), que no se distribuyen.
"""
import json
import re
import sys
from importlib import metadata
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / "THIRD_PARTY_LICENSES.txt"
SEPARADOR = "=" * 78
PATRON_LICENCIA = re.compile(r"(^|/)(LICEN[CS]E|COPYING|NOTICE)[^/]*$", re.IGNORECASE)


def _nombre_requisito(linea: str) -> str:
    return re.split(r"[\s<>=!~;\[]", linea.strip(), maxsplit=1)[0]


def _normalizar(nombre: str) -> str:
    return re.sub(r"[-_.]+", "-", nombre).lower()


def paquetes_python() -> list:
    """Cierre de dependencias de requirements.txt (sin extras)."""
    pendientes = [
        _nombre_requisito(l) for l in (RAIZ / "backend" / "requirements.txt").read_text().splitlines()
        if l.strip() and not l.startswith(("#", "-"))
    ]
    vistos = {}
    while pendientes:
        nombre = _normalizar(pendientes.pop())
        if nombre in vistos:
            continue
        try:
            dist = metadata.distribution(nombre)
        except metadata.PackageNotFoundError:
            continue
        vistos[nombre] = dist
        for req in dist.requires or []:
            if "extra ==" in req:
                continue
            marcador = req.split(";", 1)[1] if ";" in req else ""
            if "sys_platform" in marcador and "win32" not in marcador and "!=" not in marcador:
                continue
            pendientes.append(_nombre_requisito(req))
    return sorted(vistos.values(), key=lambda d: d.metadata["Name"].lower())


def licencia_python(dist) -> tuple:
    md = dist.metadata
    tipo = md.get("License-Expression") or ""
    if not tipo:
        clasif = [c.split("::")[-1].strip() for c in md.get_all("Classifier") or [] if c.startswith("License ::")]
        lic = (md.get("License") or "").strip()
        tipo = ", ".join(clasif) or (lic.splitlines()[0][:80] if lic else "Desconocida")
    textos = []
    for archivo in dist.files or []:
        if PATRON_LICENCIA.search(str(archivo).replace("\\", "/")):
            try:
                textos.append(Path(dist.locate_file(archivo)).read_text(encoding="utf-8", errors="replace").strip())
            except OSError:
                pass
    if not textos and md.get("License") and len(md.get("License")) > 200:
        textos.append(md.get("License").strip())
    return tipo, textos


def paquetes_frontend() -> list:
    """Dependencias de producción de frontend/package.json y sus dependencias."""
    modulos = RAIZ / "frontend" / "node_modules"
    pendientes = list(json.loads((RAIZ / "frontend" / "package.json").read_text(encoding="utf-8")).get("dependencies", {}))
    vistos = {}
    while pendientes:
        nombre = pendientes.pop()
        if nombre in vistos:
            continue
        carpeta = modulos / nombre
        pkg = carpeta / "package.json"
        if not pkg.is_file():
            continue
        datos = json.loads(pkg.read_text(encoding="utf-8"))
        textos = [p.read_text(encoding="utf-8", errors="replace").strip()
                  for p in sorted(carpeta.iterdir()) if p.is_file() and PATRON_LICENCIA.search(p.name)]
        vistos[nombre] = (datos.get("version", "?"), str(datos.get("license", "Desconocida")), textos)
        pendientes.extend(datos.get("dependencies", {}))
    return sorted(vistos.items())


def bloque(titulo: str, tipo: str, textos: list) -> str:
    cuerpo = "\n\n".join(textos) if textos else "(El paquete no incluye el texto de la licencia; ver su repositorio.)"
    return f"{SEPARADOR}\n{titulo}\nLicencia: {tipo}\n{SEPARADOR}\n\n{cuerpo}\n\n"


def main() -> int:
    partes = [
        "Gestor Inmobiliario: licencias de componentes de terceros\n"
        "El programa se distribuye bajo la licencia MIT (ver LICENSE). Incluye los componentes\n"
        "de terceros que se listan abajo, cada uno con su propia licencia.\n"
        "Archivo generado por packaging/licencias_terceros.py; no lo edites a mano.\n\n"
    ]
    base = Path(sys.base_prefix)
    lic_python = base / "LICENSE.txt"
    if lic_python.is_file():
        version = f"{sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}"
        partes.append(bloque(f"Python {version}", "PSF-2.0", [lic_python.read_text(encoding="utf-8", errors="replace").strip()]))
    tk_terms = base / "tcl" / "tk8.6" / "license.terms"
    tcl_terms = base / "tcl" / "tcl8.6" / "license.terms"
    if tk_terms.is_file():
        partes.append(bloque("Tk 8.6", "TCL (tipo BSD)", [tk_terms.read_text(errors="replace").strip()]))
    if tcl_terms.is_file():
        partes.append(bloque("Tcl 8.6", "TCL (tipo BSD)", [tcl_terms.read_text(errors="replace").strip()]))
    elif tk_terms.is_file():
        # La distribución de Python no trae tcl8.6/license.terms; Tcl y Tk usan los mismos términos.
        partes.append(bloque("Tcl 8.6", "TCL (tipo BSD)", ["Tcl se distribuye bajo los mismos términos de licencia que Tk 8.6 (ver el bloque anterior), con \"University of California, Sun Microsystems, Inc., Scriptics Corporation, ActiveState Corporation\" y otros como titulares."]))

    for dist in paquetes_python():
        tipo, textos = licencia_python(dist)
        partes.append(bloque(f"{dist.metadata['Name']} {dist.version} (Python)", tipo, textos))

    for nombre, (version, tipo, textos) in paquetes_frontend():
        partes.append(bloque(f"{nombre} {version} (JavaScript)", tipo, textos))

    SALIDA.write_text("".join(partes), encoding="utf-8", newline="\r\n")
    print(f"Generado {SALIDA} ({len(partes) - 1} componentes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
