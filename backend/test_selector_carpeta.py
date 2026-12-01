#!/usr/bin/env python
"""
Tests unitarios para selector_carpeta.py
Ejecutar con: python -m unittest test_selector_carpeta -v
"""

import os
import sys
import tempfile
import unittest

# Agregar el directorio padre al path para importar el módulo
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from selector_carpeta import normalizar_ruta_inicial, ruta_por_defecto


class TestNormalizarRutaInicial(unittest.TestCase):
    """Tests para la función normalizar_ruta_inicial"""
    
    def test_con_none(self):
        """None debe devolver None"""
        self.assertIsNone(normalizar_ruta_inicial(None))
    
    def test_con_cadena_vacia(self):
        """Cadena vacía debe devolver None"""
        self.assertIsNone(normalizar_ruta_inicial(''))
    
    def test_con_ruta_inexistente(self):
        """Ruta inexistente debe devolver None"""
        ruta = r'C:\Carpetas\Inexistente\Que\No\Existe'
        self.assertIsNone(normalizar_ruta_inicial(ruta))
    
    def test_con_carpeta_existente(self):
        """Carpeta existente debe devolver la ruta normalizada"""
        # Crear una carpeta temporal
        carpeta_temp = tempfile.mkdtemp()
        
        try:
            resultado = normalizar_ruta_inicial(carpeta_temp)
            esperado = os.path.normpath(carpeta_temp)
            
            self.assertEqual(resultado, esperado)
        finally:
            # Limpiar la carpeta temporal
            os.rmdir(carpeta_temp)
    
    def test_con_archivo_no_carpeta(self):
        """Ruta a archivo (no directorio) debe devolver None"""
        # Crear un archivo temporal
        with tempfile.NamedTemporaryFile(delete=False) as f:
            archivo_temp = f.name
        
        try:
            self.assertIsNone(normalizar_ruta_inicial(archivo_temp))
        finally:
            # Limpiar el archivo temporal
            os.unlink(archivo_temp)
    
    def test_con_ruta_con_espacios(self):
        """Ruta con espacios debe normalizarse correctamente"""
        carpeta_temp = tempfile.mkdtemp(prefix='carpeta con espacios ')
        
        try:
            resultado = normalizar_ruta_inicial(carpeta_temp)
            esperado = os.path.normpath(carpeta_temp)
            
            # Verificar que la ruta está normalizada (sin espacios dobles)
            self.assertNotIn('  ', resultado if resultado else '')
            self.assertEqual(resultado, esperado)
        finally:
            os.rmdir(carpeta_temp)


class TestRutaPorDefecto(unittest.TestCase):
    """Tests para la funcion ruta_por_defecto"""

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


if __name__ == '__main__':
    unittest.main()