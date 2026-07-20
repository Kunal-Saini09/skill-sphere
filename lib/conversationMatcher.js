const mongoose = require('mongoose');

function buildConversationMatch(clientId, freelancerId) {
    return {
        $or: [
            { clientId, freelancerId },
            { client: clientId, freelancer: freelancerId },
        ],
    };
}

function normalizeObjectId(value) {
    if (!value) return undefined;
    if (value instanceof mongoose.Types.ObjectId) return value;
    if (mongoose.Types.ObjectId.isValid(value)) return new mongoose.Types.ObjectId(value);
    return undefined;
}

function buildConversationCreatePayload({ clientId, freelancerId, projectId }) {
    const payload = {};

    const normalizedClientId = normalizeObjectId(clientId);
    const normalizedFreelancerId = normalizeObjectId(freelancerId);
    const normalizedProjectId = normalizeObjectId(projectId);

    if (normalizedClientId) payload.clientId = normalizedClientId;
    if (normalizedFreelancerId) payload.freelancerId = normalizedFreelancerId;
    if (normalizedProjectId) payload.projectId = normalizedProjectId;

    return payload;
}

module.exports = { buildConversationMatch, buildConversationCreatePayload };
