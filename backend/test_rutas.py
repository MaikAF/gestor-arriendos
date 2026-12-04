"""Tests unitarios para rutas.py.

Ejecutar con: py -3.12 -m unittest test_rutas -v
"""

import os
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from rutas import (
    APP_NOMBRE,
    empaquetado,
    carpeta_datos,
    preparar_carpeta_datos,
    carpeta_frontend,
    comando_selector,
)


class TestEmpaquetado(unittest.TestCase):
    def test_empaquetado_retorna_bool(self):
        self.assertIsInstance(empaquetado(), bool)

    def test_empaquetado_sin_frozen_es_false(self):
        self.assertFalse(empaquetado(frozen=False))

    def test_empaquetado_con_frozen_es_true(self):
        self.assertTrue(empaquetado(frozen=True))


class TestCarpetaDatos(unittest.TestCase):
    def test_gestor_data_dir_gana_sobre_frozen(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            entorno = {"GESTOR_DATA_DIR": tmpdir}
            result = carpeta_datos(entorno=entorno, frozen=True)
            self.assertEqual(result, Path(tmpdir))

    def test_gestor_data_dir_vacio_se_ignora(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            entorno = {"GESTOR_DATA_DIR": ""}
            result = carpeta_datos(entorno=entorno, frozen=True)
            expected = Path(os.environ.get("LOCALAPPDATA", "")) / APP_NOMBRE
            if not expected.parent.exists():
                expected = Path.home() / "AppData" / "Local" / APP_NOMBRE
            self.assertEqual(result, expected)

    def test_frozen_con_localappdata(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            entorno = {"LOCALAPPDATA": tmpdir}
            result = carpeta_datos(entorno=entorno, frozen=True)
            self.assertEqual(result, Path(tmpdir) / APP_NOMBRE)

    def test_frozen_sin_localappdata(self):
        entorno = {}
        result = carpeta_datos(entorno=entorno, frozen=True)
        expected = Path.home() / "AppData" / "Local" / APP_NOMBRE
        self.assertEqual(result, expected)

    def test_no_frozen_devuelve_base_backend(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            base_backend = Path(tmpdir)
            result = carpeta_datos(frozen=False, base_backend=base_backend)
            self.assertEqual(result, base_backend)


class TestPrepararCarpetaDatos(unittest.TestCase):
    def test_crea_las_subcarpetas_de_uploads(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            entorno = {"GESTOR_DATA_DIR": tmpdir}
            result = preparar_carpeta_datos(entorno=entorno, frozen=False)
            self.assertEqual(result, Path(tmpdir))
            self.assertTrue((Path(tmpdir) / "uploads").is_dir())
            self.assertTrue((Path(tmpdir) / "uploads" / "contratos").is_dir())
            self.assertTrue((Path(tmpdir) / "uploads" / "portadas").is_dir())
            self.assertTrue((Path(tmpdir) / "uploads" / "planillas").is_dir())


class TestCarpetaFrontend(unittest.TestCase):
    def test_none_sin_index_html_en_desarrollo(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            result = carpeta_frontend(frozen=False, meipass=None, base_backend=Path(tmpdir))
            self.assertIsNone(result)

    def test_ruta_correcta_con_index_html_en_desarrollo(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            # base_backend should be the backend directory that is a child of the project root
            # So frontend/dist should be at tmpdir/../frontend/dist
            backend_dir = Path(tmpdir) / "backend"
            frontend_dist = Path(tmpdir) / "frontend" / "dist"
            frontend_dist.mkdir(parents=True)
            (frontend_dist / "index.html").write_text("")
            result = carpeta_frontend(frozen=False, meipass=None, base_backend=backend_dir)
            self.assertEqual(result, frontend_dist)

    def test_ruta_correcta_en_empaquetado(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            meipass = Path(tmpdir)
            frontend_dist = meipass / "frontend_dist"
            frontend_dist.mkdir(parents=True)
            (frontend_dist / "index.html").write_text("")
            result = carpeta_frontend(frozen=True, meipass=meipass, base_backend=None)
            self.assertEqual(result, frontend_dist)