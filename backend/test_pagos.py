#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Tests unitarios para pagos.py
"""

import unittest
from datetime import date

from pagos import proxima_fecha_pago, calcular_aviso_pago, AVISO_PAGO_DIAS


class TestProximaFechaPago(unittest.TestCase):
    """Tests para la funcion proxima_fecha_pago"""

    def test_dia_10_hoy_5_nov_muestra_10_nov(self):
        """Dia 10 con hoy 2026-11-05 -> 2026-11-10"""
        hoy = date(2026, 11, 5)
        resultado = proxima_fecha_pago(10, hoy)
        self.assertEqual(resultado, date(2026, 11, 10))

    def test_dia_10_hoy_10_muestra_hoy(self):
        """Dia 10 con hoy 2026-11-10 -> hoy"""
        hoy = date(2026, 11, 10)
        resultado = proxima_fecha_pago(10, hoy)
        self.assertEqual(resultado, hoy)

    def test_dia_10_hoy_11_nov_muestra_10_dic(self):
        """Dia 10 con hoy 2026-11-11 -> 2026-12-10"""
        hoy = date(2026, 11, 11)
        resultado = proxima_fecha_pago(10, hoy)
        self.assertEqual(resultado, date(2026, 12, 10))

    def test_dia_31_febrero_hoy_10_febrero_muestra_28_febrero(self):
        """Dia 31 con hoy 2027-02-10 -> 2027-02-28"""
        hoy = date(2027, 2, 10)
        resultado = proxima_fecha_pago(31, hoy)
        self.assertEqual(resultado, date(2027, 2, 28))

    def test_dia_29_febrero_hoy_1_febrero_muestra_29_febrero_bisiesto(self):
        """Dia 29 con hoy 2028-02-01 -> 2028-02-29 (bisiesto)"""
        hoy = date(2028, 2, 1)
        resultado = proxima_fecha_pago(29, hoy)
        self.assertEqual(resultado, date(2028, 2, 29))

    def test_dia_5_hoy_20_diciembre_muestra_5_enero(self):
        """Dia 5 con hoy 2026-12-20 -> 2027-01-05"""
        hoy = date(2026, 12, 20)
        resultado = proxima_fecha_pago(5, hoy)
        self.assertEqual(resultado, date(2027, 1, 5))

    def test_dia_1_hoy_30_noviembre_muestra_1_diciembre(self):
        """Dia 1 con hoy 2026-11-30 -> 2026-12-01"""
        hoy = date(2026, 11, 30)
        resultado = proxima_fecha_pago(1, hoy)
        self.assertEqual(resultado, date(2026, 12, 1))


class TestCalcularAvisoPago(unittest.TestCase):
    """Tests para la funcion calcular_aviso_pago"""

    def test_dia_10_hoy_5_dias_restantes(self):
        """Dia 10 con hoy 2026-11-05 -> 2026-11-10 y aviso con 5 dias"""
        hoy = date(2026, 11, 5)
        fecha, aviso = calcular_aviso_pago(10, hoy)
        self.assertEqual(fecha, date(2026, 11, 10))
        self.assertIsNotNone(aviso)
        self.assertEqual(aviso["dias_restantes"], 5)
        self.assertEqual(aviso["mensaje"], "El pago vence en 5 d\u00edas.")

    def test_dia_10_hoy_10_hoy_mensaje_pago_hoy(self):
        """Dia 10 con hoy 2026-11-10 -> hoy, Hoy es dia de pago"""
        hoy = date(2026, 11, 10)
        fecha, aviso = calcular_aviso_pago(10, hoy)
        self.assertEqual(fecha, hoy)
        self.assertIsNotNone(aviso)
        self.assertEqual(aviso["dias_restantes"], 0)
        self.assertEqual(aviso["mensaje"], "Hoy es d\u00eda de pago.")

    def test_dia_10_hoy_11_sin_aviso(self):
        """Dia 10 con hoy 2026-11-11 -> 2026-12-10 y sin aviso"""
        hoy = date(2026, 11, 11)
        fecha, aviso = calcular_aviso_pago(10, hoy)
        self.assertEqual(fecha, date(2026, 12, 10))
        self.assertIsNone(aviso)

    def test_dia_1_hoy_30_nov_vence_manana(self):
        """Dia 1 con hoy 2026-11-30 -> 2026-12-01, El pago vence manana"""
        hoy = date(2026, 11, 30)
        fecha, aviso = calcular_aviso_pago(1, hoy)
        self.assertEqual(fecha, date(2026, 12, 1))
        self.assertIsNotNone(aviso)
        self.assertEqual(aviso["dias_restantes"], 1)
        self.assertEqual(aviso["mensaje"], "El pago vence ma\u00f1ana.")

    def test_none_retorna_none(self):
        """None -> (None, None)"""
        hoy = date(2026, 11, 5)
        fecha, aviso = calcular_aviso_pago(None, hoy)
        self.assertIsNone(fecha)
        self.assertIsNone(aviso)

    def test_dia_15_hoy_3_no_aviso(self):
        """Dia 15 con hoy 2026-11-05 -> 2026-11-15 y sin aviso (6 dias > 5)"""
        hoy = date(2026, 11, 5)
        fecha, aviso = calcular_aviso_pago(15, hoy)
        self.assertEqual(fecha, date(2026, 11, 15))
        self.assertIsNone(aviso)


if __name__ == "__main__":
    unittest.main()