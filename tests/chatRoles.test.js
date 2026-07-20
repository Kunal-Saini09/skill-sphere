const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeChatRole, getChatRoute, getRedirectChatRoute } = require('../lib/chatRole');

test('normalizes teacher and student roles to the correct chat sides', () => {
    assert.equal(normalizeChatRole('teacher'), 'client');
    assert.equal(normalizeChatRole('student'), 'freelancer');
    assert.equal(normalizeChatRole('client'), 'client');
    assert.equal(normalizeChatRole('freelancer'), 'freelancer');
});

test('falls back to freelancer for unknown roles', () => {
    assert.equal(normalizeChatRole(undefined), 'freelancer');
    assert.equal(normalizeChatRole('unknown'), 'freelancer');
});
test('returns the correct explicit chat route', () => {
    assert.equal(getChatRoute('teacher'), '/chat/client');
    assert.equal(getChatRoute('student'), '/chat/freelancer');
    assert.equal(getChatRoute(undefined), '/chat/freelancer');
});

test('returns the same route for the legacy alias and the normalized role', () => {
    assert.equal(getRedirectChatRoute('teacher'), '/chat/client');
    assert.equal(getRedirectChatRoute('student'), '/chat/freelancer');
    assert.equal(getRedirectChatRoute('client'), '/chat/client');
    assert.equal(getRedirectChatRoute('freelancer'), '/chat/freelancer');
});