const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = socketIo(server, {
    cors: { origin: "*", methods: ["GET", "POST"] }
});

const messages = {};
const users = {};

io.on('connection', (socket) => {
    console.log('Пользователь подключился:', socket.id);
    
    socket.on('register', (userId) => {
        users[userId] = socket.id;
        console.log('Зарегистрирован:', userId);
        socket.emit('registered', { success: true });
    });
    
    socket.on('private_message', (data) => {
        const { from, to, message, time } = data;
        const chatId = [from, to].sort().join('_');
        if (!messages[chatId]) messages[chatId] = [];
        messages[chatId].push({ from, to, message, time });
        
        const receiverSocketId = users[to];
        if (receiverSocketId) {
            io.to(receiverSocketId).emit('new_message', { from, message, time });
        }
        socket.emit('message_sent', { success: true });
    });
    
    socket.on('get_messages', (data) => {
        const { userId1, userId2 } = data;
        const chatId = [userId1, userId2].sort().join('_');
        socket.emit('messages_history', messages[chatId] || []);
    });
    
    socket.on('get_users', () => {
        socket.emit('users_list', Object.keys(users));
    });
    
    socket.on('disconnect', () => {
        for (let userId in users) {
            if (users[userId] === socket.id) {
                delete users[userId];
                break;
            }
        }
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log('Сервер запущен на порту ' + PORT);
});
