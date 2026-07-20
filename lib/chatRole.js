function normalizeChatRole(rawRole) {
    if (rawRole === 'teacher' || rawRole === 'client') return 'client';
    if (rawRole === 'student' || rawRole === 'freelancer') return 'freelancer';
    return 'freelancer';
}

function getChatRoute(rawRole) {
    return normalizeChatRole(rawRole) === 'client' ? '/chat/client' : '/chat/freelancer';
}

function getRedirectChatRoute(rawRole) {
    const normalizedRole = normalizeChatRole(rawRole);
    return normalizedRole === 'client' ? '/chat/client' : '/chat/freelancer';
}

module.exports = { normalizeChatRole, getChatRoute, getRedirectChatRoute };
