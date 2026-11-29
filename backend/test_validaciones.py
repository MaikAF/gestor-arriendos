#!/usr/bin/env python
"""
Tests unitarios para validaciones.py
"""

import unittest
from validaciones import validar_contacto, validar_dia_pago, validar_extension_planilla, validar_meses_atraso


class TestValidarContacto(unittest.TestCase):
    """Tests para la funcion validar_contacto"""
    
    def test_nombre_valido_con_espacios(self):
        nombre, telefono, email = validar_contacto("  Juan Perez  ", None, None)
        self.assertEqual(nombre, "Juan Perez")
        self.assertIsNone(telefono)
        self.assertIsNone(email)
    
    def test_nombre_vacio_levanta_error(self):
        with self.assertRaises(ValueError) as context:
            validar_contacto("", None, None)
        self.assertEqual(str(context.exception), "El nombre del arrendatario es obligatorio.")
    
    def test_nombre_solo_espacios_levanta_error(self):
        with self.assertRaises(ValueError) as context:
            validar_contacto("   ", None, None)
        self.assertEqual(str(context.exception), "El nombre del arrendatario es obligatorio.")
    
    def test_nombre_muy_largo_levanta_error(self):
        nombre_largo = "A" * 121
        with self.assertRaises(ValueError) as context:
            validar_contacto(nombre_largo, None, None)
        self.assertEqual(str(context.exception), "El nombre del arrendatario no puede superar 120 caracteres.")
    
    def test_telefono_valido(self):
        nombre, telefono, email = validar_contacto("Juan", "+56 9 1234 5678", None)
        self.assertEqual(nombre, "Juan")
        self.assertEqual(telefono, "+56 9 1234 5678")
        self.assertIsNone(email)
    
    def test_telefono_invalido_levanta_error(self):
        with self.assertRaises(ValueError) as context:
            validar_contacto("Juan", "abc", None)
        self.assertEqual(str(context.exception), "El teléfono del arrendatario no es válido.")
    
    def test_telefono_vacio_retorna_none(self):
        nombre, telefono, email = validar_contacto("Juan", "", None)
        self.assertIsNone(telefono)
    
    def test_email_valido(self):
        nombre, telefono, email = validar_contacto("Juan", None, "a@b.cl")
        self.assertEqual(email, "a@b.cl")
    
    def test_email_invalido_sin_arroba_levanta_error(self):
        with self.assertRaises(ValueError) as context:
            validar_contacto("Juan", None, "sin-arroba")
        self.assertEqual(str(context.exception), "El correo del arrendatario no es válido.")
    
    def test_email_vacio_retorna_none(self):
        nombre, telefono, email = validar_contacto("Juan", None, "")
        self.assertIsNone(email)
    
    def test_todos_datos_validos(self):
        nombre, telefono, email = validar_contacto("  Ana Garcia  ", "  +56 9 8765 4321  ", "  ana@test.cl  ")
        self.assertEqual(nombre, "Ana Garcia")
        self.assertEqual(telefono, "+56 9 8765 4321")
        self.assertEqual(email, "ana@test.cl")


class TestValidarDiaPago(unittest.TestCase):
    """Tests para la funcion validar_dia_pago"""

    def test_valor_valido_1(self):
        result = validar_dia_pago("1")
        self.assertEqual(result, 1)

    def test_valor_valido_31(self):
        result = validar_dia_pago("31")
        self.assertEqual(result, 31)

    def test_valor_con_espacios(self):
        result = validar_dia_pago(" 31 ")
        self.assertEqual(result, 31)

    def test_valor_vacio_levanta_error_obligatorio(self):
        with self.assertRaises(ValueError) as context:
            validar_dia_pago("")
        self.assertEqual(str(context.exception), "El día de pago es obligatorio.")

    def test_valor_none_levanta_error_obligatorio(self):
        with self.assertRaises(ValueError) as context:
            validar_dia_pago(None)
        self.assertEqual(str(context.exception), "El día de pago es obligatorio.")

    def test_valor_0_levanta_error_rango(self):
        with self.assertRaises(ValueError) as context:
            validar_dia_pago("0")
        self.assertEqual(str(context.exception), "El día de pago debe ser un número entre 1 y 31.")

    def test_valor_32_levanta_error_rango(self):
        with self.assertRaises(ValueError) as context:
            validar_dia_pago("32")
        self.assertEqual(str(context.exception), "El día de pago debe ser un número entre 1 y 31.")

    def test_valor_abc_levanta_error_rango(self):
        with self.assertRaises(ValueError) as context:
            validar_dia_pago("abc")
        self.assertEqual(str(context.exception), "El día de pago debe ser un número entre 1 y 31.")

    def test_valor_5_punto_0_levanta_error_rango(self):
        with self.assertRaises(ValueError) as context:
            validar_dia_pago("5.0")
        self.assertEqual(str(context.exception), "El día de pago debe ser un número entre 1 y 31.")


    def test_signo_y_digitos_unicode_levantan_error_rango(self):
        """int() aceptaría estos valores; la validación debe rechazarlos."""
        for valor in ("+5", "1_0", "06610662"):
            with self.assertRaises(ValueError) as context:
                validar_dia_pago(valor)
            self.assertEqual(str(context.exception), "El día de pago debe ser un número entre 1 y 31.")


class TestValidarExtensionPlanilla(unittest.TestCase):
    """Tests para la funcion validar_extension_planilla"""

    MENSAJE = "Formato de archivo no permitido. Debe ser .xlsx, .xlsm o .csv"

    def test_extension_xlsx_aceptada(self):
        validar_extension_planilla("planilla.xlsx")

    def test_extension_xlsm_aceptada(self):
        validar_extension_planilla("planilla.xlsm")

    def test_extension_csv_aceptada(self):
        validar_extension_planilla("planilla.csv")

    def test_extension_mayusculas_aceptada(self):
        validar_extension_planilla("planilla.XLSX")

    def test_extension_exe_rechazada(self):
        with self.assertRaises(ValueError) as context:
            validar_extension_planilla("programa.exe")
        self.assertEqual(str(context.exception), self.MENSAJE)

    def test_extension_bat_rechazada(self):
        with self.assertRaises(ValueError) as context:
            validar_extension_planilla("script.bat")
        self.assertEqual(str(context.exception), self.MENSAJE)

    def test_sin_extension_rechazada(self):
        with self.assertRaises(ValueError) as context:
            validar_extension_planilla("archivo")
        self.assertEqual(str(context.exception), self.MENSAJE)

    def test_extension_doble_bat_rechazada(self):
        with self.assertRaises(ValueError) as context:
            validar_extension_planilla("planilla.xlsx.bat")
        self.assertEqual(str(context.exception), self.MENSAJE)

    def test_ruta_con_ampersand_y_extension_xlsx_es_valida(self):
        validar_extension_planilla("C:/ruta/con & simbolos/planilla.xlsx")


class TestValidarMesesAtraso(unittest.TestCase):
    """Tests para la funcion validar_meses_atraso."""

    def test_valor_cero_valido(self):
        result = validar_meses_atraso("0")
        self.assertEqual(result, 0)

    def test_valor_minimo_valido(self):
        result = validar_meses_atraso("-12")
        self.assertEqual(result, -12)

    def test_valor_maximo_valido(self):
        result = validar_meses_atraso("120")
        self.assertEqual(result, 120)

    def test_valor_con_espacios_valido(self):
        result = validar_meses_atraso(" 3 ")
        self.assertEqual(result, 3)

    def test_valor_vacio_levanta_error_obligatorio(self):
        with self.assertRaises(ValueError) as context:
            validar_meses_atraso("")
        self.assertEqual(str(context.exception), "Los meses de atraso son obligatorios.")

    def test_valor_none_levanta_error_obligatorio(self):
        with self.assertRaises(ValueError) as context:
            validar_meses_atraso(None)
        self.assertEqual(str(context.exception), "Los meses de atraso son obligatorios.")

    def test_valor_mas_13_levanta_error_rango(self):
        with self.assertRaises(ValueError) as context:
            validar_meses_atraso("-13")
        self.assertEqual(str(context.exception), "Los meses de atraso deben ser un número entero entre -12 y 120.")

    def test_valor_121_levanta_error_rango(self):
        with self.assertRaises(ValueError) as context:
            validar_meses_atraso("121")
        self.assertEqual(str(context.exception), "Los meses de atraso deben ser un número entero entre -12 y 120.")

    def test_valor_signo_mas_levanta_error(self):
        with self.assertRaises(ValueError) as context:
            validar_meses_atraso("+5")
        self.assertEqual(str(context.exception), "Los meses de atraso deben ser un número entero entre -12 y 120.")

    def test_valor_guion_bajo_levanta_error(self):
        with self.assertRaises(ValueError) as context:
            validar_meses_atraso("1_0")
        self.assertEqual(str(context.exception), "Los meses de atraso deben ser un número entero entre -12 y 120.")

    def test_valor_digitos_unicode_levanta_error(self):
        with self.assertRaises(ValueError) as context:
            validar_meses_atraso("١٢")
        self.assertEqual(str(context.exception), "Los meses de atraso deben ser un número entero entre -12 y 120.")

    def test_valor_con_punto_levanta_error(self):
        with self.assertRaises(ValueError) as context:
            validar_meses_atraso("2.5")
        self.assertEqual(str(context.exception), "Los meses de atraso deben ser un número entero entre -12 y 120.")

    def test_valor_abc_levanta_error(self):
        with self.assertRaises(ValueError) as context:
            validar_meses_atraso("abc")
        self.assertEqual(str(context.exception), "Los meses de atraso deben ser un número entero entre -12 y 120.")


if __name__ == "__main__":
    unittest.main()