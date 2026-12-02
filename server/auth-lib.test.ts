import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hashPassword,
  normalizeIdentifier,
  validateEmail,
  validatePassword,
  validateUsername,
  verifyPassword,
} from './auth-lib';

test('validation helpers enforce username, email, and password policies', () => {
  assert.equal(validateUsername('fakih.admin'), null);
  assert.ok(validateUsername('ab'));
  assert.equal(validateEmail('admin@fakih.id'), null);
  assert.ok(validateEmail('not-an-email'));
  assert.equal(validatePassword('SandiKuat2026'), null);
  assert.ok(validatePassword('12345'));
  assert.equal(normalizeIdentifier(' Admin@Fakih.ID '), 'admin@fakih.id');
});

test('bcryptjs hashPassword and verifyPassword work end-to-end', async () => {
  const hash = await hashPassword('SandiRahasia2026');
  assert.ok(hash.startsWith('$2'));
  assert.equal(await verifyPassword('SandiRahasia2026', hash), true);
  assert.equal(await verifyPassword('SandiSalah', hash), false);
  assert.equal(await verifyPassword('SandiRahasia2026', 'not-a-hash'), false);
});
