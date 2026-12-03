const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const appEvents = require('../events/appEvents');
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

// @route   POST /api/auth/signup
// @desc    Register a new user with hashed password
router.post('/signup', async(req, res) => {
    try {
        const { username, email, password, role } = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({ message: 'Username, email, and password are required' });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(409).json({ message: 'User with this email already exists' });
        }

        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        const newUser = await User.create({
            username,
            email,
            password: hashedPassword,
            role: role === 'admin' ? 'admin' : 'user',
        });

        appEvents.emit('user:registered', newUser);

        return res.status(201).json({
            message: 'User registered',
            id: newUser._id,
            username: newUser.username,
            email: newUser.email,
        });
    } catch (error) {
        return res.status(500).json({ message: 'Server error during signup', error: error.message });
    }
});

// @route   POST /api/auth/login
// @desc    Authenticate user and issue JWT token
router.post('/login', async(req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        const payload = {
            id: user._id,
            username: user.username,
            email: user.email,
            role: user.role,
        };

        const token = jwt.sign(payload, process.env.JWT_SECRET, {
            expiresIn: process.env.JWT_EXPIRES_IN || '1d',
        });

        // Also attach cookie so both Bearer token & Cookie authentication work seamlessly
        res.cookie('token', token, { httpOnly: true });
        appEvents.emit('user:login', user);

        return res.status(200).json({
            message: 'Login successful',
            token,
            user: payload,
        });
    } catch (error) {
        return res.status(500).json({ message: 'Server error during login', error: error.message });
    }
});

// @route   GET /api/auth/admin/users
// @desc    RBAC demonstration - Admin-only route
router.get('/admin/users', verifyToken, authorizeRoles('admin'), async(req, res) => {
    try {
        const users = await User.find().select('-password');
        return res.status(200).json({ count: users.length, users });
    } catch (error) {
        return res.status(500).json({ message: 'Server error', error: error.message });
    }
});

module.exports = router;