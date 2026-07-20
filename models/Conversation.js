const mongoose = require('mongoose');

const ConversationSchema = new mongoose.Schema(
  {
    // Canonical (current code) field names
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    freelancerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' }, // optional link to a project

    // Legacy field names required by Mongo unique index:
    //   { project, client, freelancer }
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    freelancer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },

    lastMessage: { type: String, default: '' },
    lastMessageAt: { type: Date, default: Date.now },
    // unreadCount is keyed by userId (as a string) -> number of unread messages
    // for that user in this conversation.
    unreadCount: {
      type: Map,
      of: Number,
      default: {},
    },
  },
  { timestamps: true }
);


// One conversation per client-freelancer pair.
ConversationSchema.index({ clientId: 1, freelancerId: 1 }, { unique: true });

const Conversation = mongoose.models.Conversation || mongoose.model('Conversation', ConversationSchema);

module.exports = Conversation;
module.exports.default = Conversation;


