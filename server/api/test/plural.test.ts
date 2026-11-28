import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { pluralizeCount, pluralizeEs } from '@porteria/shared';

describe('pluralizeEs', () => {
  it('adds s after a vowel', () => {
    assert.equal(pluralizeEs('Torre'), 'torres');
    assert.equal(pluralizeEs('Casa'), 'casas');
    assert.equal(pluralizeEs('Cuarto'), 'cuartos');
  });

  it('adds es after a consonant', () => {
    assert.equal(pluralizeEs('Unidad'), 'unidades');
    assert.equal(pluralizeEs('Árbol'), 'árboles');
  });

  it('drops the accent of agudas ending in n or s', () => {
    assert.equal(pluralizeEs('Salón'), 'salones');
    assert.equal(pluralizeEs('Jardín'), 'jardines');
    assert.equal(pluralizeEs('Común'), 'comunes');
  });

  it('handles z and y', () => {
    assert.equal(pluralizeEs('Luz'), 'luces');
    assert.equal(pluralizeEs('Ley'), 'leyes');
  });

  it('keeps invariable words ending in s or x', () => {
    assert.equal(pluralizeEs('Lunes'), 'lunes');
    assert.equal(pluralizeEs('Crisis'), 'crisis');
  });

  it('keeps the original casing rules for empty values', () => {
    assert.equal(pluralizeEs(''), '');
    assert.equal(pluralizeEs('  Unidad '), 'unidades');
  });
});

describe('pluralizeCount', () => {
  it('uses the singular with one', () => {
    assert.equal(pluralizeCount('Unidad', 1), '1 unidad');
  });

  it('uses the plural with more than one', () => {
    assert.equal(pluralizeCount('Unidad', 3), '3 unidades');
    assert.equal(pluralizeCount('Salón', 2), '2 salones');
  });
});
