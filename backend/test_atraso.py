#!/usr/bin/env python
"""Tests unitarios para atraso.py (fechas fijas, nunca date.today())."""

import unittest
from datetime import date
from atraso import (
    ATRASO_MIN,
    ATRASO_MAX,
    fecha_cobro,
    ultimo_periodo_vencido,
    sumar_meses,
    diferencia_meses,
    meses_atraso,
    pagado_hasta_desde_atraso,
    estado_pago,
)


class TestUltimoPeriodoVencido(unittest.TestCase):
    """Tests para ultimo_periodo_vencido."""

    def test_dia_pago_no_esta_vencido_mismo_dia(self):
        """dia_pago=5, hoy=2026-12-05 → ultimo_periodo_vencido = 2026-11"""
        self.assertEqual(
            ultimo_periodo_vencido(5, date(2026, 12, 5)),
            "2026-11"
        )

    def test_dia_pago_ya_vencido_dia_siguiente(self):
        """dia_pago=5, hoy=2026-12-06 → ultimo_periodo_vencido = 2026-12"""
        self.assertEqual(
            ultimo_periodo_vencido(5, date(2026, 12, 6)),
            "2026-12"
        )

    def test_cambio_de_anio(self):
        """dia_pago=10, hoy=2027-01-05 → ultimo_periodo_vencido = 2026-12"""
        self.assertEqual(
            ultimo_periodo_vencido(10, date(2027, 1, 5)),
            "2026-12"
        )

    def test_febrero_ajustado_al_28(self):
        """dia_pago=31, hoy=2027-03-01 → ultimo_periodo_vencido = 2027-02"""
        self.assertEqual(
            ultimo_periodo_vencido(31, date(2027, 3, 1)),
            "2027-02"
        )

    def test_bisiesto_cobro_ese_dia(self):
        """dia_pago=31, hoy=2028-02-29 → ultimo_periodo_vencido = 2028-01"""
        self.assertEqual(
            ultimo_periodo_vencido(31, date(2028, 2, 29)),
            "2028-01"
        )


class TestSumarMeses(unittest.TestCase):
    """Tests para sumar_meses."""

    def test_sumar_un_mes(self):
        self.assertEqual(sumar_meses("2026-12", 1), "2027-01")

    def test_restar_un_mes(self):
        self.assertEqual(sumar_meses("2027-01", -1), "2026-12")

    def test_restar_diecisiete_meses(self):
        self.assertEqual(sumar_meses("2026-05", -17), "2024-12")


class TestDiferenciaMeses(unittest.TestCase):
    """Tests para diferencia_meses."""

    def test_un_mes_de_diferencia(self):
        self.assertEqual(diferencia_meses("2026-11", "2026-12"), 1)

    def test_menos_un_mes_de_diferencia(self):
        self.assertEqual(diferencia_meses("2026-12", "2026-11"), -1)

    def test_diferencia_cero(self):
        self.assertEqual(diferencia_meses("2026-12", "2026-12"), 0)


class TestMesesAtraso(unittest.TestCase):
    """Tests para meses_atraso."""

    def test_none_si_pagado_hasta_none(self):
        self.assertIsNone(meses_atraso(None, 5, date(2026, 12, 6)))

    def test_none_si_dia_pago_none(self):
        self.assertIsNone(meses_atraso("2026-11", None, date(2026, 12, 6)))

    def test_none_si_pagado_hasta_invalido(self):
        self.assertIsNone(meses_atraso("2026-13", 5, date(2026, 12, 6)))
        self.assertIsNone(meses_atraso("2026-00", 5, date(2026, 12, 6)))

    def test_atraso_sube_solo(self):
        """con pagado_hasta fijo y dia_pago=5, el 2026-12-05 da 0 y el 2026-12-06 da 1"""
        # pagado_hasta fijo en "2026-11"
        self.assertEqual(meses_atraso("2026-11", 5, date(2026, 12, 5)), 0)
        self.assertEqual(meses_atraso("2026-11", 5, date(2026, 12, 6)), 1)

    def test_ida_y_vuelta(self):
        """para N en -12, -1, 0, 1, 7, 120: meses_atraso(pagado_hasta_desde_atraso(N, d, hoy), d, hoy) == N"""
        hoy = date(2026, 12, 15)
        dia_pago = 10
        ultimo_vencido = ultimo_periodo_vencido(dia_pago, hoy)
        for N in (-12, -1, 0, 1, 7, 120):
            ph = pagado_hasta_desde_atraso(N, dia_pago, hoy)
            resultado = meses_atraso(ph, dia_pago, hoy)
            self.assertEqual(resultado, N,
                             f"Fallo para N={N}: ph={ph}, resultado={resultado}, esperado={N}")


class TestEstadoPago(unittest.TestCase):
    """Tests para estado_pago."""

    def test_none_estado(self):
        self.assertEqual(
            estado_pago(None),
            {"codigo": "sin_registrar", "mensaje": "Estado de pago sin registrar."}
        )

    def test_al_dia(self):
        self.assertEqual(
            estado_pago(0),
            {"codigo": "al_dia", "mensaje": "Al día."}
        )

    def test_un_mes_atraso(self):
        self.assertEqual(
            estado_pago(1),
            {"codigo": "atrasado", "mensaje": "1 mes de atraso."}
        )

    def test_varios_meses_atraso(self):
        self.assertEqual(
            estado_pago(3),
            {"codigo": "atrasado", "mensaje": "3 meses de atraso."}
        )

    def test_un_mes_adelantado(self):
        self.assertEqual(
            estado_pago(-1),
            {"codigo": "adelantado", "mensaje": "1 mes pagado por adelantado."}
        )

    def test_varios_meses_adelantado(self):
        self.assertEqual(
            estado_pago(-4),
            {"codigo": "adelantado", "mensaje": "4 meses pagados por adelantado."}
        )


if __name__ == "__main__":
    unittest.main()