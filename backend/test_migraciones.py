#!/usr/bin/env python
"""
Tests unitarios para migraciones.py
"""

import os
import sqlite3
import tempfile
import unittest
from pathlib import Path

from sqlalchemy import create_engine, Column, Integer, String, Date, Float
from sqlalchemy.orm import declarative_base

from migraciones import aplicar_migraciones, COLUMNAS_ADITIVAS


class TestMigraciones(unittest.TestCase):
    """Tests para la funcion aplicar_migraciones"""
    
    def setUp(self):
        """Crear BD temporal con tabla propiedades antigua"""
        self.temp_dir = tempfile.TemporaryDirectory()
        self.db_path = Path(self.temp_dir.name) / "arriendos.db"
        
        # Crear BD con tabla propiedades antigua (sin columnas de arrendatario)
        conn = sqlite3.connect(str(self.db_path))
        cursor = conn.cursor()
        
        cursor.execute("""
            CREATE TABLE propiedades (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nombre TEXT NOT NULL,
                foto_portada TEXT,
                contrato_pdf TEXT,
                fecha_inicio DATE NOT NULL,
                fecha_termino DATE NOT NULL,
                fecha_ultimo_ipc DATE NOT NULL,
                monto_arriendo REAL NOT NULL,
                carpeta_videos_local TEXT
            )
        """)
        
        # Insertar una fila de prueba
        cursor.execute("""
            INSERT INTO propiedades (nombre, fecha_inicio, fecha_termino, fecha_ultimo_ipc, monto_arriendo)
            VALUES ('Propiedad Test', '2023-01-01', '2024-01-01', '2023-01-01', 100000.0)
        """)
        
        conn.commit()
        conn.close()
        
        # Crear engine apuntando a la BD temporal
        self.engine = create_engine(f"sqlite:///{self.db_path}", connect_args={"check_same_thread": False})
    
    def tearDown(self):
        """Limpiar recursos"""
        self.engine.dispose()
        self.temp_dir.cleanup()
    
    def test_columnas_agregadas(self):
        """Se deben agregar todas las columnas aditivas faltantes"""
        agregadas = aplicar_migraciones(self.engine, self.db_path)
        
        self.assertIn("propiedades.arrendatario_nombre", agregadas)
        self.assertIn("propiedades.arrendatario_telefono", agregadas)
        self.assertIn("propiedades.arrendatario_email", agregadas)
        self.assertIn("propiedades.dia_pago", agregadas)
        self.assertIn("propiedades.pagado_hasta", agregadas)
        self.assertEqual(len(agregadas), len(COLUMNAS_ADITIVAS["propiedades"]))
    
    def test_backup_creado(self):
        """Se debe crear exactamente 1 archivo backup"""
        agregadas = aplicar_migraciones(self.engine, self.db_path)
        
        # Buscar archivos backup
        backups = list(Path(self.temp_dir.name).glob("*.backup-*.db"))
        self.assertEqual(len(backups), 1)
    
    def test_fila_intacta(self):
        """La fila de prueba debe estar intacta con los nuevos campos en NULL"""
        agregadas = aplicar_migraciones(self.engine, self.db_path)
        
        # Verificar con sqlite3 directamente
        conn = sqlite3.connect(str(self.db_path))
        cursor = conn.cursor()
        cursor.execute("SELECT nombre, arrendatario_nombre, arrendatario_telefono, arrendatario_email FROM propiedades")
        fila = cursor.fetchone()
        conn.close()
        
        self.assertEqual(fila[0], 'Propiedad Test')
        self.assertIsNone(fila[1])
        self.assertIsNone(fila[2])
        self.assertIsNone(fila[3])
    
    def test_segunda_ejecucion_no_crea_backup(self):
        """Una segunda ejecucion devuelve [] y no crea otro respaldo"""
        # Primera ejecucion
        primera = aplicar_migraciones(self.engine, self.db_path)
        self.assertEqual(len(primera), len(COLUMNAS_ADITIVAS["propiedades"]))
        
        # Contar backups antes de segunda ejecucion
        backups_antes = list(Path(self.temp_dir.name).glob("*.backup-*.db"))
        
        # Segunda ejecucion
        segunda = aplicar_migraciones(self.engine, self.db_path)
        
        # Debe devolver lista vacia
        self.assertEqual(segunda, [])
        
        # No debe crear otro backup
        backups_despues = list(Path(self.temp_dir.name).glob("*.backup-*.db"))
        self.assertEqual(len(backups_despues), 1)
    
    def test_bd_nueva_sin_migrar(self):
        """Una BD nueva creada con metadata.create_all devuelve []"""
        # Crear nueva BD en otro path
        nueva_db_path = Path(self.temp_dir.name) / "arriendos_nueva.db"
        nueva_engine = create_engine(f"sqlite:///{nueva_db_path}", connect_args={"check_same_thread": False})
        
        # Crear modelo temporal con las mismas columnas que models.Propiedad
        Base = declarative_base()
        
        class Propiedad(Base):
            __tablename__ = "propiedades"
            id = Column(Integer, primary_key=True, autoincrement=True)
            nombre = Column(String, nullable=False)
            foto_portada = Column(String, nullable=True)
            contrato_pdf = Column(String, nullable=True)
            fecha_inicio = Column(Date, nullable=False)
            fecha_termino = Column(Date, nullable=False)
            fecha_ultimo_ipc = Column(Date, nullable=False)
            monto_arriendo = Column(Float, nullable=False)
            carpeta_videos_local = Column(String, nullable=True)
            arrendatario_nombre = Column(String, nullable=True)
            arrendatario_telefono = Column(String, nullable=True)
            arrendatario_email = Column(String, nullable=True)
            dia_pago = Column(Integer, nullable=True)
            pagado_hasta = Column(String, nullable=True)
        
        Base.metadata.create_all(nueva_engine)
        
        # Ejecutar migraciones sobre BD nueva
        agregadas = aplicar_migraciones(nueva_engine, nueva_db_path)
        
        # Debe devolver [] porque la tabla ya tiene todas las columnas por create_all
        backups = list(Path(self.temp_dir.name).glob("arriendos_nueva.backup-*.db"))
        
        nueva_engine.dispose()
        
        # Debe devolver [] porque no faltan columnas
        self.assertEqual(agregadas, [])
        self.assertEqual(len(backups), 0)


if __name__ == "__main__":
    unittest.main()