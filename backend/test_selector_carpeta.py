#!/usr/bin/env python
"""Tests unitarios para selector_carpeta.py.

Ejecutar con: python -m unittest test_selector_carpeta -v
"""

import os
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from selector_carpeta import (
    normalizar_ruta_inicial,
    ruta_por_defecto,
    seleccionar_carpeta,
    main,
)


class TestNormalizarRutaInicial(unittest.TestCase):
    def test_con_none(self):
        self.assertIsNone(normalizar_ruta_inicial(None))

    def test_con_cadena_vacia(self):
        self.assertIsNone(normalizar_ruta_inicial(''))

    def test_con_ruta_inexistente(self):
        ruta = r'C:\Carpetas\Inexistente\Que\No\Existe'
        self.assertIsNone(normalizar_ruta_inicial(ruta))

    def test_con_carpeta_existente(self):
        carpeta_temp = tempfile.mkdtemp()
        try:
            resultado = normalizar_ruta_inicial(carpeta_temp)
            esperado = os.path.normpath(carpeta_temp)
            self.assertEqual(resultado, esperado)
        finally:
            os.rmdir(carpeta_temp)

    def test_con_archivo_no_carpeta(self):
        with tempfile.NamedTemporaryFile(delete=False) as f:
            archivo_temp = f.name
        try:
            self.assertIsNone(normalizar_ruta_inicial(archivo_temp))
        finally:
            os.unlink(archivo_temp)

    def test_con_ruta_con_espacios(self):
        carpeta_temp = tempfile.mkdtemp(prefix='carpeta con espacios ')
        try:
            resultado = normalizar_ruta_inicial(carpeta_temp)
            esperado = os.path.normpath(carpeta_temp)
            self.assertEqual(resultado, esperado)
        finally:
            os.rmdir(carpeta_temp)


class TestRutaPorDefecto(unittest.TestCase):
    def _crear_home_con(self, carpetas):
        home = tempfile.mkdtemp()
        for carpeta in carpetas:
            os.makedirs(os.path.join(home, *carpeta), exist_ok=True)
        return home

    def _borrar_home(self, home):
        import shutil
        shutil.rmtree(home, ignore_errors=True)

    def _ejecutar(self, carpetas, esperado):
        home = self._crear_home_con(carpetas)
        try:
            self.assertEqual(ruta_por_defecto(home), os.path.join(home, *esperado))
        finally:
            self._borrar_home(home)

    def test_devuelve_desktop_si_existe(self):
        self._ejecutar([["Desktop"]], ["Desktop"])

    def test_devuelve_onedrive_escritorio_solo_si_existe(self):
        self._ejecutar(
            [["OneDrive", "Escritorio"]], ["OneDrive", "Escritorio"]
        )

    def test_desktop_gana_a_onedrive_desktop(self):
        home = self._crear_home_con([["Desktop"], ["OneDrive", "Desktop"]])
        try:
            self.assertEqual(ruta_por_defecto(home), os.path.join(home, "Desktop"))
        finally:
            self._borrar_home(home)

    def test_sin_ninguna_devuelve_home(self):
        home = self._crear_home_con([])
        try:
            self.assertEqual(ruta_por_defecto(home), home)
        finally:
            self._borrar_home(home)

    def test_home_inexistente_devuelve_none(self):
        self.assertIsNone(ruta_por_defecto(r"C:\Carpeta\Que\No\Existe"))

    def test_main_con_salida(self):
        home = self._crear_home_con([["Desktop"]])
        try:
            with patch('selector_carpeta.seleccionar_carpeta', return_value={"ruta": None}):
                argv = ["C:/Desktop", "--salida", "ruta.json"]
                exit_code = main(argv)
            self.assertEqual(exit_code, 0)
            import json
            with open("ruta.json", "r", encoding="utf-8") as f:
                data = json.load(f)
            self.assertIn("ruta", data)
        finally:
            self._borrar_home(home)
            if os.path.exists("ruta.json"):
                os.unlink("ruta.json")

    def test_main_sin_salida(self):
        home = self._crear_home_con([["Desktop"]])
        try:
            with patch('selector_carpeta.seleccionar_carpeta', return_value={"ruta": None}):
                argv = ["C:/Desktop"]
                exit_code = main(argv)
            self.assertEqual(exit_code, 0)
            self.assertFalse(os.path.exists("ruta.json"))
        finally:
            self._borrar_home(home)

    def test_main_ruta_inicial_le_pasa_a_seleccionar_carpeta(self):
        ruta_inicial_prueba = "C:/Probar"
        with patch('selector_carpeta.seleccionar_carpeta') as mock_seleccionar:
            mock_seleccionar.return_value = {"ruta": None}
            argv = ["C:/Probar"]
            main(argv)
            mock_seleccionar.assert_called_once()
            call_kwargs = mock_seleccionar.call_args
            # Verificar que la ruta inicial fue pasada
            self.assertIn(ruta_inicial_prueba, str(call_kwargs))


class TestSeleccionarCarpeaExterno(unittest.TestCase):
    def test_seleccionar_carpeta_con_ruta(self):
        """Test que normalizar_ruta_inicial funciona con una ruta dada."""
        carpeta_temp = tempfile.mkdtemp()
        try:
            resultado = normalizar_ruta_inicial(carpeta_temp)
            self.assertEqual(resultado, os.path.normpath(carpeta_temp))
        finally:
            os.rmdir(carpeta_temp)


if __name__ == '__main__':
    unittest.main()