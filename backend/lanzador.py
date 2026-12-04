"""Punto de entrada de la app instalada (GestorInmobiliario.exe).

- `GestorInmobiliario.exe --seleccionar-carpeta [ruta] --salida <archivo>`:
  abre el diálogo de carpeta (lo usa POST /api/seleccionar-carpeta) y termina.
- Sin argumentos:
  1. Si ya hay una instancia viva (instancia.json + /api/latido), solo abre el navegador.
  2. Si no, elige un puerto libre, arranca uvicorn EN ESTE PROCESO y abre el navegador.
  3. Se apaga solo cuando la pestaña deja de enviar latidos (ver arranque.debe_cerrar).

En desarrollo también funciona: `py -3.12 lanzador.py` desde backend/ (usa frontend/dist si existe).
"""
import os
import sys
import threading
import time
import webbrowser
from datetime import datetime
from pathlib import Path

import rutas
from arranque import (
    ACTIVIDAD,
    debe_cerrar,
    escribir_instancia,
    instancia_responde,
    leer_instancia,
    puerto_libre,
)

ESPERA_ARRANQUE = 30   # s máximos para que uvicorn quede escuchando
INTERVALO_VIGILANCIA = 5


def _url(puerto: int) -> str:
    return f"http://127.0.0.1:{puerto}/"


def _redirigir_salida(datos: Path) -> None:
    """Un .exe sin consola tiene sys.stdout/stderr en None: se envían a gestor.log."""
    if sys.stdout is None or sys.stderr is None:
        log = open(datos / "gestor.log", "a", encoding="utf-8", buffering=1)
        if sys.stdout is None:
            sys.stdout = log
        if sys.stderr is None:
            sys.stderr = log
    print(f"\n=== Gestor Inmobiliario: inicio {datetime.now():%Y-%m-%d %H:%M:%S} ===")


def _borrar_instancia_propia(archivo: Path, puerto: int) -> None:
    datos = leer_instancia(archivo)
    if datos is not None and datos["puerto"] == puerto:
        try:
            archivo.unlink()
        except OSError:
            pass


def vigilar(servidor, puerto: int, archivo: Path) -> None:
    """Espera a que uvicorn arranque, abre el navegador y lo apaga por inactividad."""
    limite = time.monotonic() + ESPERA_ARRANQUE
    while not servidor.started:
        if time.monotonic() > limite or servidor.should_exit:
            print("El servidor no arrancó a tiempo.")
            return
        time.sleep(0.2)

    escribir_instancia(archivo, puerto, os.getpid())
    print(f"Servidor listo en {_url(puerto)}")
    webbrowser.open(_url(puerto))

    inicio = time.monotonic()
    while not servidor.should_exit:
        time.sleep(INTERVALO_VIGILANCIA)
        if debe_cerrar(time.monotonic(), inicio, ACTIVIDAD.ultimo):
            print("Sin actividad del navegador: se apaga el servidor.")
            servidor.should_exit = True


def main() -> int:
    # Modo selector de carpeta (subproceso de POST /api/seleccionar-carpeta)
    if sys.argv[1:2] == ["--seleccionar-carpeta"]:
        from selector_carpeta import main as selector_main
        return selector_main(sys.argv[2:])

    datos = rutas.preparar_carpeta_datos()
    _redirigir_salida(datos)
    archivo = datos / "instancia.json"

    # Instancia única: si ya hay una viva, solo se abre otra pestaña
    instancia = leer_instancia(archivo)
    if instancia is not None and instancia_responde(instancia["puerto"]):
        print(f"Ya hay una instancia en el puerto {instancia['puerto']}: se abre el navegador.")
        webbrowser.open(_url(instancia["puerto"]))
        return 0

    puerto = puerto_libre()
    os.environ["GESTOR_PUERTO"] = str(puerto)  # antes de importar main (PUERTO_PROPIO)

    import uvicorn
    import main as aplicacion

    config = uvicorn.Config(aplicacion.app, host="127.0.0.1", port=puerto, log_level="info")
    servidor = uvicorn.Server(config)
    threading.Thread(target=vigilar, args=(servidor, puerto, archivo), daemon=True).start()
    try:
        servidor.run()
    finally:
        _borrar_instancia_propia(archivo, puerto)
        print(f"=== Fin {datetime.now():%Y-%m-%d %H:%M:%S} ===")
    return 0


if __name__ == "__main__":
    sys.exit(main())
