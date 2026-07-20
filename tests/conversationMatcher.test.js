const test = require('node:test');
const assert = require('node:assert/strict');
const { buildConversationCreatePayload } = require('../lib/conversationMatcher');

test('buildConversationCreatePayload only keeps valid object ids', () => {
    const payload = buildConversationCreatePayload({
        clientId: '507f1f77bcf86cd799439011',
        freelancerId: 'bad-id',
        projectId: '507f1f77bcf86cd799439013',
    });

    assert.equal(payload.clientId.toString(), '507f1f77bcf86cd799439011');
    assert.equal(payload.freelancerId, undefined);
    assert.equal(payload.projectId.toString(), '507f1f77bcf86cd799439013');
});
