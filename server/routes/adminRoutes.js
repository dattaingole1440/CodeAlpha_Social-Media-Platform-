/**
 * ConnectHub — Admin Routes
 * /api/admin/*
 * All routes require authentication + admin role.
 */

const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');

// All admin routes require authentication and admin role
router.use(auth);
router.use(admin);

// Dashboard
router.get('/stats', adminController.getStats);

// User management
router.get('/users', adminController.getUsers);
router.delete('/users/:id', adminController.deleteUser);
router.put('/users/:id/role', adminController.changeUserRole);

// Post management
router.get('/posts', adminController.getPosts);
router.delete('/posts/:id', adminController.deletePost);

// Comment management
router.get('/comments', adminController.getComments);
router.delete('/comments/:id', adminController.deleteComment);

module.exports = router;
