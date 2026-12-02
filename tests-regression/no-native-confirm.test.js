import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

function findNativeConfirm(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const file = new URL(entry.name + (entry.isDirectory() ? '/' : ''), directory);
    if (entry.isDirectory()) return findNativeConfirm(file);
    if (!/\.[cm]?[jt]sx?$/.test(entry.name)) return [];
    return /\b(?:window|globalThis)\s*(?:\.\s*confirm|\[\s*['"]confirm['"]\s*\])\s*\(/.test(readFileSync(file, 'utf8')) ? [file.pathname] : [];
  });
}

test('web uses the system confirmation instead of native browser confirmation', () => {
  assert.deepEqual(findNativeConfirm(new URL('../src/', import.meta.url)), []);
});

