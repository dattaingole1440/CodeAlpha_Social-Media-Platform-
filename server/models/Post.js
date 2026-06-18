/**
 * ConnectHub — Post Model
 * Handles social posts with text content, images, likes, and metadata.
 */

const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
  content: {
    type: String,
    maxlength: [5000, 'Post content cannot exceed 5000 characters'],
    default: ''
  },
  images: [{
    type: String // Array of image file paths
  }],
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Post must have an author']
  },
  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  commentCount: {
    type: Number,
    default: 0
  },
  shares: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Index for feed queries and search
postSchema.index({ author: 1, createdAt: -1 });
postSchema.index({ createdAt: -1 });
postSchema.index({ content: 'text' });

// Virtual for like count
postSchema.virtual('likeCount').get(function () {
  return this.likes ? this.likes.length : 0;
});

postSchema.set('toJSON', { virtuals: true });
postSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Post', postSchema);
