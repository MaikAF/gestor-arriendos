import unittest

from seguridad_red import (
    ORIGENES_PERMITIDOS,
    HOSTS_PERMITIDOS,
    origen_permitido,
    leer_puerto,
)


class TestLeerPuerto(unittest.TestCase):
    def test_valor_none_devuelve_none(self):
        self.assertIsNone(leer_puerto(None))

    def test_valor_vacio_devuelve_none(self):
        self.assertIsNone(leer_puerto(""))

    def test_valor_invalido_devuelve_none(self):
        for valor in ("abc", "90000", "-1", "1.5", "null"):
            with self.subTest(valor=valor):
                self.assertIsNone(leer_puerto(valor))

    def test_valor_valido_devuelve_entero(self):
        for valor, esperado in [("1", 1), ("8000", 8000), ("65535", 65535)]:
            with self.subTest(valor=valor):
                self.assertEqual(leer_puerto(valor), esperado)


class TestOrigenPermitidoConPuertoPropio(unittest.TestCase):
    def test_localhost_y_127_0_0_1_con_puerto_propio(self):
        for puerto in (8000, 8080, 9000):
            with self.subTest(puerto=puerto):
                self.assertTrue(
                    origen_permitido(f"http://127.0.0.1:{puerto}", puerto)
                )
                self.assertTrue(
                    origen_permitido(f"http://localhost:{puerto}", puerto)
                )

    def test_localhost_con_puerto_diferente_no_permitido(self):
        for puerto_propio in (8000, 9000):
            for origen in ("http://localhost:9999", "http://localhost:7777"):
                with self.subTest(puerto_propio=puerto_propio, origen=origen):
                    self.assertFalse(origen_permitido(origen, puerto_propio))

    def test_127_0_0_1_con_puerto_diferente_no_permitido(self):
        for puerto_propio in (8000, 9000):
            for origen in ("http://127.0.0.1:9999", "http://127.0.0.1:7777"):
                with self.subTest(puerto_propio=puerto_propio, origen=origen):
                    self.assertFalse(origen_permitido(origen, puerto_propio))

    def test_none_origin_con_puerto_propio(self):
        self.assertTrue(origen_permitido(None, 8000))
        self.assertTrue(origen_permitido("", 8000))

    def test_origenes_estandar_siguen_permitidos(self):
        for origen in ORIGENES_PERMITIDOS:
            with self.subTest(origen=origen):
                self.assertTrue(origen_permitido(origen, 9000))


class TestOrigenPermitido(unittest.TestCase):
    def test_origenes_permitidos_devuelven_true(self):
        for origen in (
            None,
            "",
            "http://localhost:3000",
            "http://127.0.0.1:3000",
            "http://localhost:8000",
            "http://127.0.0.1:8000",
        ):
            with self.subTest(origen=origen):
                self.assertTrue(origen_permitido(origen))

    def test_origenes_no_permitidos_devuelven_false(self):
        for origen in (
            "http://evil.com",
            "null",
            "http://localhost:3001",
            "http://localhost:3000/",
            "HTTP://localhost:3000",
            "http://192.168.1.10:3000",
        ):
            with self.subTest(origen=origen):
                self.assertFalse(origen_permitido(origen))


class TestHostsPermitidos(unittest.TestCase):
    def test_hosts_no_contienen_comodines(self):
        self.assertNotIn("0.0.0.0", HOSTS_PERMITIDOS)
        self.assertNotIn("*", HOSTS_PERMITIDOS)

    def test_origenes_no_contienen_comodin(self):
        self.assertNotIn("*", ORIGENES_PERMITIDOS)


if __name__ == "__main__":
    unittest.main()
