require('dotenv').config();
const http = require('http');
const path = require('path');
const express = require('express');
const { Server } = require('socket.io');

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const noteRoutes = require('./routes/noteRoutes');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Connect to MongoDB
connectDB();

// Built-in Express middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/notes', noteRoutes);

// Health check route
app.get('/', (req, res) => {
    res.json({ status: 'Secure Connect & Communication Platform API Running' });
});

// Real-Time Socket.IO Communication
io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);

    // Auto-join default 'general' room on connect
    socket.join('general');
    console.log(`${socket.id} joined room general`);

    // Allow joining custom rooms
    socket.on('joinRoom', ({ username, room }) => {
        const targetRoom = room || 'general';
        socket.join(targetRoom);
        console.log(`${username || socket.id} joined room ${targetRoom}`);
    });

    // Broadcast real-time chat messages to room
    socket.on('chatMessage', ({ room = 'general', username = 'User', message }) => {
        console.log(`[${room}] ${username}: ${message}`);
        io.to(room).emit('message', { room, username, message });
    });

    socket.on('disconnect', () => {
        console.log(`User disconnected: ${socket.id}`);
    });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`[server] listening on http://localhost:${PORT}`);
});