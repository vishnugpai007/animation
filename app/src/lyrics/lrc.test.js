import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLrc, getActiveLineIndex } from './lrc.js';

test('parseLrc parses standard timestamps and strips metadata/blank lines', () => {
  const input = [
    '[ar:Artist Name]',
    '[ti:Song Title]',
    '[00:12.50] First line',
    '[00:18.000] Second line',
    '[01:02.5] Third line',
    '[01:10.00]   '
  ].join('\n');

  const lines = parseLrc(input);
  assert.deepEqual(lines, [
    { timeMs: 12_500, text: 'First line' },
    { timeMs: 18_000, text: 'Second line' },
    { timeMs: 62_500, text: 'Third line' }
  ]);
});

test('parseLrc handles multiple timestamps per line and sorts output', () => {
  const input = '[00:30.00][00:10.00]Chorus\n[00:20.00]Verse';
  const lines = parseLrc(input);
  assert.deepEqual(lines, [
    { timeMs: 10_000, text: 'Chorus' },
    { timeMs: 20_000, text: 'Verse' },
    { timeMs: 30_000, text: 'Chorus' }
  ]);
});

test('parseLrc returns empty array for invalid input', () => {
  assert.deepEqual(parseLrc(''), []);
  assert.deepEqual(parseLrc(null), []);
  assert.deepEqual(parseLrc('plain text without timestamps'), []);
});

test('getActiveLineIndex selects the right line across boundaries', () => {
  const lines = [
    { timeMs: 5_000, text: 'A' },
    { timeMs: 10_000, text: 'B' },
    { timeMs: 20_000, text: 'C' }
  ];

  assert.equal(getActiveLineIndex(lines, 0), -1);
  assert.equal(getActiveLineIndex(lines, 4_999), -1);
  assert.equal(getActiveLineIndex(lines, 5_000), 0);
  assert.equal(getActiveLineIndex(lines, 9_999), 0);
  assert.equal(getActiveLineIndex(lines, 10_000), 1);
  assert.equal(getActiveLineIndex(lines, 25_000), 2);
  assert.equal(getActiveLineIndex([], 10_000), -1);
});
