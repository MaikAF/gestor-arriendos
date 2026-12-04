"""Tests para arranque.py: registro, puertos y gestión de instancia única."""
import json
import os
import socket
import tempfile
import threading
import time
import unittest
from pathlib import Path
from unittest.mock import patch

from arranque import (
    ACTIVIDAD,
    ESPERA_INICIAL,
    ESPERA_SIN_LATIDO,
    RegistroActividad,
    debe_cerrar,
    instancia_responde,
    leer_instancia,
    puerto_libre,
    escribir_instancia,
)


class TestRegistroActividad(unittest.TestCase):
    def test_registro_inicial_es_none(self):
        registro = RegistroActividad()
        self.assertIsNone(registro.ultimo)

    def test_registrar_actualiza_ultimo(self):
        registro = RegistroActividad()
        registro.registrar()
        self.assertIsNotNone(registro.ultimo)

    def test_registro_multiple_veces(self):
        registro = RegistroActividad()
        t1 = time.monotonic()
        registro.registrar()
        t2 = time.monotonic()
        self.assertIsNotNone(registro.ultimo)
        self.assertGreaterEqual(registro.ultimo, t1)
        self.assertLessEqual(registro.ultimo, t2)

    def test_actividad_es_thread_safe(self):
        registro = RegistroActividad()
        errores = []

        def escribir(i):
            try:
                for _ in range(100):
                    registro.registrar()
            except Exception as e:
                errores.append(e)

        hilos = [threading.Thread(target=escribir, args=(i,)) for i in range(10)]
        for h in hilos:
            h.start()
        for h in hilos:
            h.join()

        self.assertEqual(len(errores), 0)
        self.assertIsNotNone(registro.ultimo)


class TestDebeCerrar(unittest.TestCase):
    def test_sin_latido_inicial_espera(self):
        ahora = time.monotonic()
        inicio = ahora - 200  # Más de 180 segundos desde el inicio, sin latido
        ultimo = None
        self.assertTrue(debe_cerrar(ahora, inicio, ultimo))

    def test_sin_latido_dentro_espera_inicial(self):
        ahora = time.monotonic()
        inicio = ahora - 10  # Solo 10 segundos desde el inicio
        ultimo = None
        self.assertFalse(debe_cerrar(ahora, inicio, ultimo))

    def test_con_latido_dentro_espera(self):
        ahora = time.monotonic()
        inicio = ahora - 10
        ultimo = ahora - 10
        self.assertFalse(debe_cerrar(ahora, inicio, ultimo))

    def test_con_latido_fuera_espera_sin_latido(self):
        ahora = time.monotonic()
        inicio = ahora - 200
        ultimo = ahora - 160
        self.assertTrue(debe_cerrar(ahora, inicio, ultimo))

    def test_sin_latido_mas_alla_de_espera_inicial(self):
        ahora = time.monotonic()
        inicio = ahora - 200  # Más de 180 segundos de espera inicial
        ultimo = None
        self.assertTrue(debe_cerrar(ahora, inicio, ultimo))


class TestPuertoLibre(unittest.TestCase):
    def test_devuelve_entero_valido(self):
        puerto = puerto_libre()
        self.assertIsInstance(puerto, int)
        self.assertGreaterEqual(puerto, 1)
        self.assertLessEqual(puerto, 65535)

    def test_reutilizacion_inmediata(self):
        puerto1 = puerto_libre()
        puerto2 = puerto_libre()
        # Los puertos pueden ser diferentes por cierre inmediato
        # lo importante es que ambos sean válidos
        self.assertIsInstance(puerto2, int)


class TestInstanciaJSON(unittest.TestCase):
    def test_escribir_y_leer_instancia(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            archivo = Path(tmpdir) / "instancia.json"
            puerto = 8080
            pid = 12345

            escribir_instancia(archivo, puerto, pid)
            self.assertTrue(archivo.exists())

            datos = leer_instancia(archivo)
            self.assertIsNotNone(datos)
            self.assertEqual(datos["puerto"], puerto)
            self.assertEqual(datos["pid"], pid)

    def test_leer_instancia_inexistente(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            archivo = Path(tmpdir) / "noexiste.json"
            datos = leer_instancia(archivo)
            self.assertIsNone(datos)

    def test_leer_instancia_json_invalido(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            archivo = Path(tmpdir) / "instancia.json"
            archivo.write_text("no es json")
            datos = leer_instancia(archivo)
            self.assertIsNone(datos)

    def test_leer_instancia_puerto_invalido(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            archivo = Path(tmpdir) / "instancia.json"
            archivo.write_text(json.dumps({"puerto": 99999, "pid": 12345}))
            datos = leer_instancia(archivo)
            self.assertIsNone(datos)

    def test_leer_instancia_pid_invalido(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            archivo = Path(tmpdir) / "instancia.json"
            archivo.write_text(json.dumps({"puerto": 8080, "pid": "noentero"}))
            datos = leer_instancia(archivo)
            self.assertIsNone(datos)


class TestInstanciaResponde(unittest.TestCase):
    def test_no_responde_sin_servidor(self):
        puerto = puerto_libre()
        self.assertFalse(instancia_responde(puerto))


if __name__ == "__main__":
    unittest.main()