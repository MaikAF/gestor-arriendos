"""
Migraciones aditivas para la base de datos SQLite.

`models.Base.metadata.create_all` no agrega columnas a tablas que ya existen, así que las columnas
nuevas de tablas existentes se declaran aquí. Reglas:
- Solo `ALTER TABLE ... ADD COLUMN`, nunca DROP, RENAME, DELETE ni UPDATE.
- Antes de cualquier ALTER se hace UN respaldo del archivo de la BD (`<nombre>.backup-<fecha>.db`).
- Los nombres de tablas y columnas salen solo de la constante COLUMNAS_ADITIVAS, nunca de una entrada externa.
"""

import shutil
from datetime import datetime
from pathlib import Path
from typing import List

from sqlalchemy import inspect, text

# Columnas aditivas por tabla. Las tareas futuras agregan columnas aquí (y en models.py).
COLUMNAS_ADITIVAS = {
    "propiedades": [
        ("arrendatario_nombre", "VARCHAR"),
        ("arrendatario_telefono", "VARCHAR"),
        ("arrendatario_email", "VARCHAR"),
        ("dia_pago", "INTEGER"),
        ("pagado_hasta", "VARCHAR"),
    ]
}


def _columnas_faltantes(engine) -> List[tuple]:
    """Devuelve [(tabla, columna, tipo), ...] declaradas en COLUMNAS_ADITIVAS que no existen en la BD."""
    inspector = inspect(engine)
    tablas = set(inspector.get_table_names())
    faltantes = []
    for tabla, columnas in COLUMNAS_ADITIVAS.items():
        if tabla not in tablas:
            continue  # create_all la crea completa
        existentes = {col["name"] for col in inspector.get_columns(tabla)}
        faltantes.extend((tabla, col, tipo) for col, tipo in columnas if col not in existentes)
    return faltantes


def aplicar_migraciones(engine, db_path: Path) -> List[str]:
    """
    Agrega las columnas faltantes. Devuelve ["tabla.columna", ...] (lista vacía si no había nada que hacer).
    """
    faltantes = _columnas_faltantes(engine)
    if not faltantes:
        return []

    db_path = Path(db_path)
    if db_path.exists():
        timestamp = datetime.now().strftime("%Y%m%d-%H%M%S")
        backup_path = db_path.with_name(f"{db_path.stem}.backup-{timestamp}.db")
        shutil.copy2(db_path, backup_path)
        print(f"[migraciones] Respaldo creado antes de migrar: {backup_path}")

    # SQLite ejecuta DDL dentro de la transacción: si un ALTER falla, no queda ninguno aplicado.
    with engine.begin() as conn:
        for tabla, columna, tipo in faltantes:
            conn.execute(text(f"ALTER TABLE {tabla} ADD COLUMN {columna} {tipo}"))

    agregadas = [f"{tabla}.{columna}" for tabla, columna, _ in faltantes]
    print(f"[migraciones] Columnas agregadas: {', '.join(agregadas)}")
    return agregadas
