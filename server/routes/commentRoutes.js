/**
 * ConnectHub — Comment Routes
 * /api/comments/*
 */

const express = require('express');
const router = express.Router();
const commentController = require('../controllers/commentController');
const auth = require('../middleware/auth');
const { sanitizeInput } = require('../middleware/validation');

// Apply sanitization
router.use(sanitizeInput);

// All comment routes require authentication
router.use(auth);

// Comments on a post
router.post('/:postId', commentController.addComment);
router.get('/:postId', commentController.getComments);

// Individual comment actions
router.put('/:id', commentController.updateComment);
router.delete('/:id', commentController.deleteComment);

// Nested replies
router.post('/:id/reply', commentController.addReply);
router.get('/:id/replies', commentController.getReplies);

module.exports = router;
