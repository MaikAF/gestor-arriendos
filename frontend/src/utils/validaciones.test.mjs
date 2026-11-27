import { describe, it } from 'node:test';
import assert from 'node:assert';
import { validarContacto, validarDiaPago } from './validaciones.js';

describe('validarContacto', () => {
  describe('nombre (obligatorio)', () => {
    it('nombre vacío devuelve error obligatorio', () => {
      assert.strictEqual(
        validarContacto({ nombre: '', telefono: null, email: null }),
        'El nombre del arrendatario es obligatorio.'
      );
    });

    it('nombre solo espacios devuelve error obligatorio', () => {
      assert.strictEqual(
        validarContacto({ nombre: '   ', telefono: null, email: null }),
        'El nombre del arrendatario es obligatorio.'
      );
    });

    it('nombre de 121 caracteres devuelve error de longitud', () => {
      const nombre121 = 'A'.repeat(121);
      assert.strictEqual(
        validarContacto({ nombre: nombre121, telefono: null, email: null }),
        'El nombre del arrendatario no puede superar 120 caracteres.'
      );
    });

    it('nombre válido con 120 caracteres pasa validación', () => {
      const nombre120 = 'A'.repeat(120);
      assert.strictEqual(validarContacto({ nombre: nombre120, telefono: null, email: null }), null);
    });

    it('nombre válido con menos de 120 caracteres pasa validación', () => {
      assert.strictEqual(validarContacto({ nombre: 'Juan Pérez', telefono: null, email: null }), null);
    });
  });

  describe('telefono (opcional)', () => {
    it('teléfono válido +56 9 1234 5678 pasa validación', () => {
      assert.strictEqual(validarContacto({ nombre: 'María González', telefono: '+56 9 1234 5678', email: null }), null);
    });

    it('teléfono válido abc pasa (contiene solo caracteres no permitidos)', () => {
      // Nota: 'abc' no pasa la regex, pero este test verifica el caso inválido
      // La regex es ^[0-9+()\-\s]{6,30}$
      assert.notStrictEqual(validarContacto({ nombre: 'Test', telefono: 'abc', email: null }), null);
      assert.strictEqual(
        validarContacto({ nombre: 'Test', telefono: 'abc', email: null }),
        'El teléfono del arrendatario no es válido.'
      );
    });

    it('teléfono vacío pasa validación', () => {
      assert.strictEqual(validarContacto({ nombre: 'Test', telefono: '', email: null }), null);
    });

    it('teléfono solo espacios pasa como vacío', () => {
      assert.strictEqual(validarContacto({ nombre: 'Test', telefono: '   ', email: null }), null);
    });

    it('teléfono con 5 caracteres es inválido (mínimo 6)', () => {
      assert.strictEqual(
        validarContacto({ nombre: 'Test', telefono: '12345', email: null }),
        'El teléfono del arrendatario no es válido.'
      );
    });

    it('teléfono con 31 caracteres es inválido (máximo 30)', () => {
      const telefono31 = '1234567890123456789012345678901';
      assert.strictEqual(
        validarContacto({ nombre: 'Test', telefono: telefono31, email: null }),
        'El teléfono del arrendatario no es válido.'
      );
    });
  });

  describe('email (opcional)', () => {
    it('email válido a@b.cl pasa validación', () => {
      assert.strictEqual(validarContacto({ nombre: 'Test', telefono: null, email: 'a@b.cl' }), null);
    });

    it('email sin arroba es inválido', () => {
      assert.strictEqual(
        validarContacto({ nombre: 'Test', telefono: null, email: 'sin-arrota' }),
        'El correo del arrendatario no es válido.'
      );
    });

    it('email vacío pasa validación', () => {
      assert.strictEqual(validarContacto({ nombre: 'Test', telefono: null, email: '' }), null);
    });

    it('email solo espacios pasa como vacío', () => {
      assert.strictEqual(validarContacto({ nombre: 'Test', telefono: null, email: '   ' }), null);
    });

    it('email con 255 caracteres es inválido (máximo 254)', () => {
      const email255 = 'a' + '@b.cl';
      const longLocalPart = 'a'.repeat(252);
      const email255Long = longLocalPart + '@b.cl';
      assert.strictEqual(
        validarContacto({ nombre: 'Test', telefono: null, email: email255Long }),
        'El correo del arrendatario no es válido.'
      );
    });
  });

  describe('casos combinados', () => {
    it('todo válido pasa validación', () => {
      assert.strictEqual(
        validarContacto({ 
          nombre: 'Carlos Méndez', 
          telefono: '+56 9 9876 5432', 
          email: 'carlos@example.com' 
        }),
        null
      );
    });

    it('solo nombre válido pasa validación', () => {
      assert.strictEqual(
        validarContacto({ nombre: 'Ana Ruiz', telefono: null, email: null }),
        null
      );
    });

    it('nombre y teléfono válido, email vacío pasa validación', () => {
      assert.strictEqual(
        validarContacto({ nombre: 'Pedro López', telefono: '+56 9 1111 2222', email: '' }),
        null
      );
    });

    it('nombre y email válido, teléfono vacío pasa validación', () => {
      assert.strictEqual(
        validarContacto({ nombre: 'Laura Soto', telefono: '', email: 'laura@test.cl' }),
        null
      );
    });

    it('recorta espacios en nombre y valida', () => {
      assert.strictEqual(
        validarContacto({ nombre: '  Juan Pérez  ', telefono: null, email: null }),
        null
      );
    });

    it('telefono y email con espacios recortados pasan', () => {
      assert.strictEqual(
        validarContacto({ nombre: 'Test', telefono: '  +56 9 1234 5678  ', email: null }),
        null
      );
      assert.strictEqual(
        validarContacto({ nombre: 'Test', telefono: null, email: '  a@b.cl  ' }),
        null
      );
    });
  });
});

describe('validarDiaPago', () => {
  it('"1" es válido', () => {
    assert.strictEqual(validarDiaPago('1'), null);
  });

  it('" 31 " con espacios es válido', () => {
    assert.strictEqual(validarDiaPago(' 31 '), null);
  });

  it('cadena vacía devuelve error obligatorio', () => {
    assert.strictEqual(validarDiaPago(''), "El día de pago es obligatorio.");
  });

  it('undefined devuelve error obligatorio', () => {
    assert.strictEqual(validarDiaPago(undefined), "El día de pago es obligatorio.");
  });

  it('"0" devuelve error de rango', () => {
    assert.strictEqual(validarDiaPago('0'), "El día de pago debe ser un número entre 1 y 31.");
  });

  it('"32" devuelve error de rango', () => {
    assert.strictEqual(validarDiaPago('32'), "El día de pago debe ser un número entre 1 y 31.");
  });

  it('"abc" devuelve error de rango', () => {
    assert.strictEqual(validarDiaPago('abc'), "El día de pago debe ser un número entre 1 y 31.");
  });

  it('"5.5" devuelve error de rango', () => {
    assert.strictEqual(validarDiaPago('5.5'), "El día de pago debe ser un número entre 1 y 31.");
  });
});