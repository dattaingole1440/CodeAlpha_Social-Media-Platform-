/**
 * ConnectHub — Express Server Entry Point
 * Sets up Express app, middleware, routes, and static file serving.
 */

require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const connectDB = require('./config/db');

// Import Routes
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const postRoutes = require('./routes/postRoutes');
const commentRoutes = require('./routes/commentRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const adminRoutes = require('./routes/adminRoutes');

// Connect to Database
connectDB();

const app = express();

// --------------- Middleware ---------------

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// CORS
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Security headers (relaxed CSP for local dev)
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));

// --------------- Static Files ---------------

// Serve client files
app.use(express.static(path.join(__dirname, '..', 'client')));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// --------------- API Routes ---------------

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// --------------- Client Routes (SPA Fallback) ---------------

// Serve specific HTML pages
app.get('/', (req, res) => res.sendFile(path.join(__dirname, '..', 'client', 'index.html')));
app.get('/home', (req, res) => res.sendFile(path.join(__dirname, '..', 'client', 'home.html')));
app.get('/profile', (req, res) => res.sendFile(path.join(__dirname, '..', 'client', 'profile.html')));
app.get('/profile/:username', (req, res) => res.sendFile(path.join(__dirname, '..', 'client', 'profile.html')));
app.get('/search', (req, res) => res.sendFile(path.join(__dirname, '..', 'client', 'search.html')));
app.get('/notifications', (req, res) => res.sendFile(path.join(__dirname, '..', 'client', 'notifications.html')));
app.get('/settings', (req, res) => res.sendFile(path.join(__dirname, '..', 'client', 'settings.html')));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, '..', 'client', 'admin.html')));

// --------------- Error Handling ---------------

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Server Error:', err.stack);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

// --------------- Start Server ---------------

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 ConnectHub server running on http://localhost:${PORT}`);
  console.log(`📁 Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;
