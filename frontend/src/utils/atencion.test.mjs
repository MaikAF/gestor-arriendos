import { describe, it } from 'node:test';
import assert from 'node:assert';
import { requiereAtencion } from './atencion.js';

describe('requiereAtencion', () => {
  describe('por color de alerta', () => {
    it('color rojo devuelve true', () => {
      assert.strictEqual(requiereAtencion({ alerta: { color: 'rojo' } }), true);
    });

    it('color Amarillo (con mayúscula) devuelve true', () => {
      assert.strictEqual(requiereAtencion({ alerta: { color: 'Amarillo' } }), true);
    });

    it('color naranja devuelve true', () => {
      assert.strictEqual(requiereAtencion({ alerta: { color: 'naranja' } }), true);
    });

    it('color verde devuelve false', () => {
      assert.strictEqual(requiereAtencion({ alerta: { color: 'verde' } }), false);
    });
  });

  describe('por alerta urgente', () => {
    it('urgente: true con color verde devuelve true', () => {
      assert.strictEqual(requiereAtencion({ alerta: { color: 'verde', urgente: true } }), true);
    });
  });

  describe('por meses de atraso', () => {
    it('color verde con meses_atraso 1 devuelve true', () => {
      assert.strictEqual(requiereAtencion({ alerta: { color: 'verde' }, meses_atraso: 1 }), true);
    });

    it('color verde con meses_atraso 3 devuelve true', () => {
      assert.strictEqual(requiereAtencion({ alerta: { color: 'verde' }, meses_atraso: 3 }), true);
    });

    it('color verde con meses_atraso 0 devuelve false', () => {
      assert.strictEqual(requiereAtencion({ alerta: { color: 'verde' }, meses_atraso: 0 }), false);
    });

    it('color verde con meses_atraso -2 devuelve false', () => {
      assert.strictEqual(requiereAtencion({ alerta: { color: 'verde' }, meses_atraso: -2 }), false);
    });

    it('color verde con meses_atraso null devuelve false', () => {
      assert.strictEqual(requiereAtencion({ alerta: { color: 'verde' }, meses_atraso: null }), false);
    });
  });

  describe('sin alerta pero con atraso', () => {
    it('sin alerta y con meses_atraso 2 devuelve true', () => {
      assert.strictEqual(requiereAtencion({ meses_atraso: 2 }), true);
    });
  });

  describe('casos nulos o indefinidos', () => {
    it('requiereAtencion(null) devuelve false', () => {
      assert.strictEqual(requiereAtencion(null), false);
    });

    it('requiereAtencion(undefined) devuelve false', () => {
      assert.strictEqual(requiereAtencion(undefined), false);
    });

    it('requiereAtencion({}) devuelve false', () => {
      assert.strictEqual(requiereAtencion({}), false);
    });
  });
});