/**
 * ConnectHub — Post Routes
 * /api/posts/*
 */

const express = require('express');
const router = express.Router();
const postController = require('../controllers/postController');
const auth = require('../middleware/auth');
const { uploadMultiple } = require('../middleware/upload');
const { sanitizeInput } = require('../middleware/validation');

// Apply sanitization
router.use(sanitizeInput);

// All post routes require authentication
router.use(auth);

// Feed & discovery (must be before /:id)
router.get('/feed', postController.getFeed);
router.get('/trending', postController.getTrending);
router.get('/search', postController.searchPosts);
router.get('/user/:userId', postController.getUserPosts);

// CRUD
router.post('/', uploadMultiple, postController.createPost);
router.get('/:id', postController.getPost);
router.put('/:id', postController.updatePost);
router.delete('/:id', postController.deletePost);

// Engagement
router.post('/:id/like', postController.toggleLike);
router.get('/:id/likes', postController.getLikes);
router.post('/:id/share', postController.sharePost);

module.exports = router;
