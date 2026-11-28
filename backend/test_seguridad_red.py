import unittest

from seguridad_red import ORIGENES_PERMITIDOS, HOSTS_PERMITIDOS, origen_permitido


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
