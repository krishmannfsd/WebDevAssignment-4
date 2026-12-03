const EventEmitter = require('events');

class AppEmitter extends EventEmitter {}
const appEvents = new AppEmitter();

// Event listeners for audit logging
appEvents.on('user:registered', (user) => {
    console.log(`[EventEmitter] New user registered: ${user.username} (${user.email})`);
});

appEvents.on('user:login', (user) => {
    console.log(`[EventEmitter] User logged in: ${user.username} [Role: ${user.role}]`);
});

appEvents.on('note:created', ({ username, title }) => {
    console.log(`[EventEmitter] Note "${title}" created by ${username}`);
});

module.exports = appEvents;