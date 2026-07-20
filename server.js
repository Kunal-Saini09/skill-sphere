/**
 * Custom Next.js server with Socket.io attached.
 *
 * WHY a custom server: Next.js API routes (serverless-style) can't hold a
 * persistent WebSocket connection open. Socket.io needs a real long-lived
 * HTTP server to upgrade connections on, so we create one manually here and
 * hand normal page/API requests off to Next as usual.
 */

import { createServer } from 'http';
import { parse } from 'url';
import fs from 'fs';
import { join } from 'path';
import next from 'next';
import { Server } from 'socket.io';

// -------------------------
// Load .env.local early
// -------------------------
// IMPORTANT: lib/dbConnect.js reads process.env at module init time.
// So env vars MUST be set before importing ./lib/dbConnect.js.
try {
    // Prefer dotenv if installed
    try {
        const dotenv = await import('dotenv');
        dotenv.config({ path: join(process.cwd(), '.env.local') });
    } catch {
        // Manual fallback
        const envPath = join(process.cwd(), '.env.local');
        if (fs.existsSync(envPath)) {
            const raw = fs.readFileSync(envPath, 'utf8');
            raw.split(/\r?\n/).forEach((line) => {
                const trimmed = line.trim();
                if (!trimmed || trimmed.startsWith('#')) return;
                const idx = trimmed.indexOf('=');
                if (idx === -1) return;
                const key = trimmed.slice(0, idx).trim();
                const val = trimmed.slice(idx + 1).trim();
                if (process.env[key] === undefined) process.env[key] = val;
            });
        }
    }
} catch {
    // ignore; existing environment variables may already be set
}

// Delay importing dbConnect until after env is loaded.
let dbConnect;
let dbConnectReady = false;



// Models are CommonJS (module.exports). When loaded from ESM, the actual
// model is often under .default. Load them in a way that works in both.
let Message;
let Conversation;



const dev = process.env.NODE_ENV !== 'production';
const app = next({ dev });
const handle = app.getRequestHandler();
const port = process.env.PORT || 3000;

app.prepare().then(async () => {
    // Load CJS models in a CJS-safe way.
    const MessageMod = await import('./models/Message.js');
    const ConversationMod = await import('./models/Conversation.js');
    Message = MessageMod.default ?? MessageMod;
    Conversation = ConversationMod.default ?? ConversationMod;

    if (!dbConnectReady) {
        const dbConnectModule = await import('./lib/dbConnect.js');
        dbConnect = dbConnectModule.default;
        dbConnectReady = true;
    }

    await dbConnect();


    const httpServer = createServer((req, res) => {
        // Preserve original querystring for Next.js route matching (important for NextAuth callbacks)
        const rawUrl = req.url || "";
        const parsedUrl = parse(rawUrl, true);
        handle(req, res, parsedUrl);
    });


    const io = new Server(httpServer, {
        cors: {
            origin: process.env.CLIENT_ORIGIN || '*',
            methods: ['GET', 'POST'],
        },
        transports: ['polling', 'websocket'],
    });

    const onlineUsers = new Map();

    io.on('connection', (socket) => {
        socket.on('register', (userId) => {
            if (!userId) return;
            socket.userId = String(userId);
            socket.join(socket.userId);

            if (!onlineUsers.has(socket.userId)) onlineUsers.set(socket.userId, new Set());
            onlineUsers.get(socket.userId).add(socket.id);

            io.emit('presence_update', { userId: socket.userId, online: true });
        });

        socket.on('join_conversation', (conversationId) => {
            if (conversationId) socket.join(`conversation_${conversationId}`);
        });

        socket.on('leave_conversation', (conversationId) => {
            if (conversationId) socket.leave(`conversation_${conversationId}`);
        });

        socket.on('send_message', async (payload, callback) => {
            try {
                const { conversationId, senderId, receiverId, text } = payload || {};
                if (!conversationId || !senderId || !receiverId || !text || !text.trim()) {
                    if (callback) callback({ ok: false, error: 'Missing fields' });
                    return;
                }

                const message = await Message.create({

                    conversationId,
                    senderId,
                    receiverId,
                    text: text.trim(),
                });

                await Conversation.findByIdAndUpdate(conversationId, {
                    lastMessage: text.trim(),
                    lastMessageAt: new Date(),
                    $inc: { [`unreadCount.${receiverId}`]: 1 },
                }, { new: true });

                const outgoing = {
                    _id: message._id,
                    conversationId,
                    senderId,
                    receiverId,
                    text: message.text,
                    createdAt: message.createdAt,
                    read: false,
                };

                io.to(String(receiverId)).emit('receive_message', outgoing);
                io.to(String(senderId)).emit('receive_message', outgoing);

                if (callback) callback({ ok: true, message: outgoing });
            } catch (err) {
                console.error('send_message error:', err);
                if (callback) callback({ ok: false, error: 'Server error' });
            }
        });

        socket.on('typing', ({ conversationId, userId }) => {
            socket.to(`conversation_${conversationId}`).emit('typing', { conversationId, userId });
        });

        socket.on('stop_typing', ({ conversationId, userId }) => {
            socket.to(`conversation_${conversationId}`).emit('stop_typing', { conversationId, userId });
        });

        socket.on('mark_read', async ({ conversationId, userId }) => {
            try {
                await Message.updateMany(

                    { conversationId, receiverId: userId, read: false },
                    { $set: { read: true } }
                );

                await Conversation.findByIdAndUpdate(conversationId, {
                    $set: { [`unreadCount.${userId}`]: 0 },
                });


                io.to(`conversation_${conversationId}`).emit('messages_read', { conversationId, userId });
            } catch (err) {
                console.error('mark_read error:', err);
            }
        });

        socket.on('disconnect', () => {
            if (!socket.userId) return;
            const set = onlineUsers.get(socket.userId);
            if (set) {
                set.delete(socket.id);
                if (set.size === 0) {
                    onlineUsers.delete(socket.userId);
                    io.emit('presence_update', { userId: socket.userId, online: false });
                }
            }
        });
    });

    httpServer.listen(port, () => {
        console.log(`> Ready on http://localhost:${port}`);
    });
});

