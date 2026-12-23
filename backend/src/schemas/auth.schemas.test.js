// Unit tests for changePasswordSchema (run with `npm test`): the server-side
// rules of the password change that do not need a database.
import test from 'node:test';
import assert from 'node:assert/strict';
import { changePasswordSchema } from './auth.schemas.js';

const ok = (d) => changePasswordSchema.safeParse(d).success;

test('accepts a valid change', () => {
    assert.equal(ok({ currentPassword: '123456', newPassword: 'nueva-clave-1' }), true);
});
test('rejects a new password shorter than 8', () => {
    assert.equal(ok({ currentPassword: '123456', newPassword: 'corta' }), false);
});
test('rejects a new password longer than 72 (bcrypt limit)', () => {
    assert.equal(ok({ currentPassword: '123456', newPassword: 'x'.repeat(73) }), false);
});
test('rejects a new password equal to the current one', () => {
    assert.equal(ok({ currentPassword: 'misma-clave-1', newPassword: 'misma-clave-1' }), false);
});
test('rejects a missing current password', () => {
    assert.equal(ok({ newPassword: 'nueva-clave-1' }), false);
});
test('rejects unknown keys (strict)', () => {
    assert.equal(ok({ currentPassword: '123456', newPassword: 'nueva-clave-1', role: 'trainer' }), false);
});
