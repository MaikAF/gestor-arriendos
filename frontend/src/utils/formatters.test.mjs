import { describe, it } from 'node:test';
import assert from 'node:assert';
import { formatDate, isoToDisplay, displayToIso, maskDateInput } from './formatters.js';

describe('formatDate', () => {
  it('formatDate - normal case: converts ISO to dd/mm/aaaa', () => {
    assert.strictEqual(formatDate('2025-03-15'), '15/03/2025');
  });

  it('formatDate - empty string returns Sin fecha', () => {
    assert.strictEqual(formatDate(''), 'Sin fecha');
  });

  it('formatDate - null/undefined returns Sin fecha', () => {
    assert.strictEqual(formatDate(null), 'Sin fecha');
    assert.strictEqual(formatDate(undefined), 'Sin fecha');
  });

  it('formatDate - invalid format returns original string', () => {
    assert.strictEqual(formatDate('invalid'), 'invalid');
    assert.strictEqual(formatDate('15/03/2025'), '15/03/2025');
  });

  it('formatDate - full parameter has no effect (always dd/mm/aaaa)', () => {
    assert.strictEqual(formatDate('2025-03-15', true), '15/03/2025');
  });

  it('formatDate - pads with leading zeros', () => {
    assert.strictEqual(formatDate('2025-01-05'), '05/01/2025');
    assert.strictEqual(formatDate('2025-12-09'), '09/12/2025');
  });
});

describe('isoToDisplay', () => {
  it('isoToDisplay - converts ISO to dd/mm/aaaa', () => {
    assert.strictEqual(isoToDisplay('2025-03-15'), '15/03/2025');
  });

  it('isoToDisplay - empty string returns empty', () => {
    assert.strictEqual(isoToDisplay(''), '');
  });

  it('isoToDisplay - null/undefined returns empty', () => {
    assert.strictEqual(isoToDisplay(null), '');
    assert.strictEqual(isoToDisplay(undefined), '');
  });

  it('isoToDisplay - invalid format returns empty', () => {
    assert.strictEqual(isoToDisplay('invalid'), '');
    assert.strictEqual(isoToDisplay('15/03/2025'), ''); // dd/mm/yyyy is not ISO format
    assert.strictEqual(isoToDisplay('2025-3-15'), ''); // missing leading zeros
  });
});

describe('displayToIso', () => {
  it('displayToIso - valid date converts to ISO', () => {
    assert.strictEqual(displayToIso('15/03/2025'), '2025-03-15');
  });

  it('displayToIso - leap year 29/02/2024 is valid', () => {
    assert.strictEqual(displayToIso('29/02/2024'), '2024-02-29');
  });

  it('displayToIso - 29/02/2025 is invalid (not a leap year)', () => {
    assert.strictEqual(displayToIso('29/02/2025'), null);
  });

  it('displayToIso - 31/04 is invalid (April has 30 days)', () => {
    assert.strictEqual(displayToIso('31/04/2025'), null);
  });

  it('displayToIso - month 13 is invalid', () => {
    assert.strictEqual(displayToIso('15/13/2025'), null);
  });

  it('displayToIso - empty/invalid returns null', () => {
    assert.strictEqual(displayToIso(''), null);
    assert.strictEqual(displayToIso('15-03-2025'), null); // wrong separator
    assert.strictEqual(displayToIso('15/3/2025'), null); // missing leading zero
  });

  it('displayToIso - incomplete text returns null', () => {
    assert.strictEqual(displayToIso('15/03'), null);
    assert.strictEqual(displayToIso('15'), null);
  });
});

describe('maskDateInput', () => {
  it('maskDateInput - partial input: 1503 -> 15/03', () => {
    assert.strictEqual(maskDateInput('1503'), '15/03');
  });

  it('maskDateInput - complete input: 15032025 -> 15/03/2025', () => {
    assert.strictEqual(maskDateInput('15032025'), '15/03/2025');
  });

  it('maskDateInput - with letters removes non-digits', () => {
    assert.strictEqual(maskDateInput('15abc032025'), '15/03/2025');
    assert.strictEqual(maskDateInput('ab1503cd'), '15/03');
  });

  it('maskDateInput - more than 8 digits truncates to 8', () => {
    assert.strictEqual(maskDateInput('150320251234'), '15/03/2025');
    assert.strictEqual(maskDateInput('123456789012'), '12/34/5678');
  });

  it('maskDateInput - handles leading zeros', () => {
    assert.strictEqual(maskDateInput('03052025'), '03/05/2025');
    assert.strictEqual(maskDateInput('3052025'), '30/52/025'); // 7 digits: 30/52/025
  });

  it('maskDateInput - single digit days/months', () => {
    assert.strictEqual(maskDateInput('532025'), '53/20/25'); // 6 digits: 53/20/25
  });

  it('maskDateInput - various lengths', () => {
    assert.strictEqual(maskDateInput('1'), '1');
    assert.strictEqual(maskDateInput('12'), '12');
    assert.strictEqual(maskDateInput('123'), '12/3');
    assert.strictEqual(maskDateInput('1234'), '12/34');
    assert.strictEqual(maskDateInput('12345'), '12/34/5');
    assert.strictEqual(maskDateInput('123456'), '12/34/56');
    assert.strictEqual(maskDateInput('1234567'), '12/34/567');
  });

  it('maskDateInput - empty string returns empty', () => {
    assert.strictEqual(maskDateInput(''), '');
  });

  it('maskDateInput - only non-digits returns empty', () => {
    assert.strictEqual(maskDateInput('abc'), '');
    assert.strictEqual(maskDateInput('---'), '');
  });
});