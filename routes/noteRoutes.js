const express = require('express');
const Note = require('../models/Note');
const { verifyToken } = require('../middleware/authMiddleware');
const appEvents = require('../events/appEvents');

const router = express.Router();

// Protect all routes in this router with JWT verification
router.use(verifyToken);

// @route   POST /api/notes
// @desc    Create a new personal note
router.post('/', async(req, res) => {
    try {
        const { title, content } = req.body;

        if (!title || !content) {
            return res.status(400).json({ message: 'Title and content are required' });
        }

        const note = await Note.create({
            title,
            content,
            owner: req.user.id,
        });

        appEvents.emit('note:created', { username: req.user.username, title: note.title });

        return res.status(201).json(note);
    } catch (error) {
        return res.status(500).json({ message: 'Failed to create note', error: error.message });
    }
});

// @route   GET /api/notes
// @desc    Get all notes belonging to the logged-in user
router.get('/', async(req, res) => {
    try {
        const notes = await Note.find({ owner: req.user.id }).sort({ createdAt: 1 });
        return res.status(200).json(notes);
    } catch (error) {
        return res.status(500).json({ message: 'Failed to fetch notes', error: error.message });
    }
});

// @route   PUT /api/notes/:id
// @desc    Update a specific note owned by the logged-in user
router.put('/:id', async(req, res) => {
    try {
        const { title, content } = req.body;
        const note = await Note.findOneAndUpdate({ _id: req.params.id, owner: req.user.id }, { title, content }, { new: true, runValidators: true });

        if (!note) {
            return res.status(404).json({ message: 'Note not found or unauthorized' });
        }

        return res.status(200).json(note);
    } catch (error) {
        return res.status(500).json({ message: 'Failed to update note', error: error.message });
    }
});

// @route   DELETE /api/notes/:id
// @desc    Delete a specific note owned by the logged-in user
router.delete('/:id', async(req, res) => {
    try {
        const note = await Note.findOneAndDelete({ _id: req.params.id, owner: req.user.id });

        if (!note) {
            return res.status(404).json({ message: 'Note not found or unauthorized' });
        }

        return res.status(200).json({ message: 'Note deleted successfully', id: note._id });
    } catch (error) {
        return res.status(500).json({ message: 'Failed to delete note', error: error.message });
    }
});

module.exports = router;