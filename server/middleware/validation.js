/**
 * ConnectHub — Input Validation & Sanitization Middleware
 * Validates and sanitizes user input to prevent XSS and injection attacks.
 */

const xss = require('xss');

/**
 * Recursively sanitize all string values in an object
 */
const sanitizeObject = (obj) => {
  if (typeof obj === 'string') {
    return xss(obj.trim());
  }
  if (Array.isArray(obj)) {
    return obj.map(sanitizeObject);
  }
  if (obj && typeof obj === 'object') {
    const sanitized = {};
    for (const key of Object.keys(obj)) {
      sanitized[key] = sanitizeObject(obj[key]);
    }
    return sanitized;
  }
  return obj;
};

/**
 * Middleware: sanitize req.body, req.query, and req.params
 */
const sanitizeInput = (req, res, next) => {
  if (req.body) req.body = sanitizeObject(req.body);
  if (req.query) req.query = sanitizeObject(req.query);
  if (req.params) req.params = sanitizeObject(req.params);
  next();
};

/**
 * Validate email format
 */
const isValidEmail = (email) => {
  return /^\S+@\S+\.\S+$/.test(email);
};

/**
 * Validate username format (alphanumeric + underscores, 3-30 chars)
 */
const isValidUsername = (username) => {
  return /^[a-zA-Z0-9_]{3,30}$/.test(username);
};

module.exports = { sanitizeInput, isValidEmail, isValidUsername };
