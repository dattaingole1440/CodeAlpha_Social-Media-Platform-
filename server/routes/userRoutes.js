/**
 * ConnectHub — User Routes
 * /api/users/*
 */

const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const auth = require('../middleware/auth');
const { uploadSingle } = require('../middleware/upload');
const { sanitizeInput } = require('../middleware/validation');

// Apply sanitization
router.use(sanitizeInput);

// All user routes require authentication
router.use(auth);

// Search & suggestions (must be before /:username to avoid conflict)
router.get('/search', userController.searchUsers);
router.get('/suggested', userController.getSuggestedUsers);

// Profile management
router.put('/profile', userController.updateProfile);
router.put('/profile-pic', uploadSingle, userController.updateProfilePic);
router.put('/cover-photo', uploadSingle, userController.updateCoverPhoto);

// Follow system
router.post('/:id/follow', userController.toggleFollow);
router.get('/:id/followers', userController.getFollowers);
router.get('/:id/following', userController.getFollowing);

// Get user profile (must be last to avoid catching other routes)
router.get('/:username', userController.getUserProfile);

module.exports = router;
