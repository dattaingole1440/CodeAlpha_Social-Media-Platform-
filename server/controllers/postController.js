/**
 * ConnectHub — Post Controller
 * Handles post CRUD, likes, feed, trending, and search.
 */

const Post = require('../models/Post');
const User = require('../models/User');
const Comment = require('../models/Comment');
const Notification = require('../models/Notification');
const fs = require('fs');
const path = require('path');

/**
 * POST /api/posts
 * Create a new post (text and/or images)
 */
exports.createPost = async (req, res) => {
  try {
    const { content } = req.body;
    const images = req.files ? req.files.map(f => `/uploads/${f.filename}`) : [];

    if (!content && images.length === 0) {
      return res.status(400).json({ error: 'Post must have content or at least one image.' });
    }

    if (content && content.length > 5000) {
      return res.status(400).json({ error: 'Post content cannot exceed 5000 characters.' });
    }

    const post = await Post.create({
      content: content || '',
      images,
      author: req.user._id
    });

    // Populate author details for response
    await post.populate('author', 'name username profilePic');

    res.status(201).json({ post });
  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * GET /api/posts/feed?page=1&limit=10
 * Get home feed — posts from followed users + own posts
 */
exports.getFeed = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const currentUser = await User.findById(req.user._id);
    const feedUsers = [...currentUser.following, currentUser._id];

    const posts = await Post.find({ author: { $in: feedUsers } })
      .populate('author', 'name username profilePic')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Post.countDocuments({ author: { $in: feedUsers } });

    res.json({
      posts,
      page,
      totalPages: Math.ceil(total / limit),
      hasMore: skip + posts.length < total
    });
  } catch (error) {
    console.error('Get feed error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * GET /api/posts/trending?page=1&limit=10
 * Get trending posts — most liked posts from the last 7 days
 */
exports.getTrending = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const posts = await Post.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      { $addFields: { likeCount: { $size: '$likes' } } },
      { $sort: { likeCount: -1, createdAt: -1 } },
      { $skip: skip },
      { $limit: limit }
    ]);

    // Populate author details
    await Post.populate(posts, { path: 'author', select: 'name username profilePic' });

    res.json({ posts, page });
  } catch (error) {
    console.error('Get trending error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * GET /api/posts/user/:userId?page=1
 * Get posts by a specific user
 */
exports.getUserPosts = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const posts = await Post.find({ author: req.params.userId })
      .populate('author', 'name username profilePic')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Post.countDocuments({ author: req.params.userId });

    res.json({
      posts,
      page,
      totalPages: Math.ceil(total / limit),
      hasMore: skip + posts.length < total
    });
  } catch (error) {
    console.error('Get user posts error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * GET /api/posts/:id
 * Get a single post by ID
 */
exports.getPost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('author', 'name username profilePic')
      .populate('likes', 'name username profilePic');

    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    res.json({ post });
  } catch (error) {
    console.error('Get post error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * PUT /api/posts/:id
 * Edit a post (only by author)
 */
exports.updatePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'You can only edit your own posts.' });
    }

    const { content } = req.body;
    if (content !== undefined) {
      if (content.length > 5000) {
        return res.status(400).json({ error: 'Post content cannot exceed 5000 characters.' });
      }
      post.content = content;
    }

    await post.save();
    await post.populate('author', 'name username profilePic');

    res.json({ post });
  } catch (error) {
    console.error('Update post error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * DELETE /api/posts/:id
 * Delete a post (by author or admin)
 */
exports.deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    if (post.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'You can only delete your own posts.' });
    }

    // Delete associated images
    if (post.images && post.images.length > 0) {
      post.images.forEach(img => {
        const imgPath = path.join(__dirname, '..', '..', img);
        if (fs.existsSync(imgPath)) {
          fs.unlinkSync(imgPath);
        }
      });
    }

    // Delete associated comments
    await Comment.deleteMany({ post: post._id });

    // Delete associated notifications
    await Notification.deleteMany({ post: post._id });

    await Post.findByIdAndDelete(post._id);

    res.json({ message: 'Post deleted successfully.' });
  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * POST /api/posts/:id/like
 * Toggle like/unlike on a post
 */
exports.toggleLike = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    const userId = req.user._id;
    const isLiked = post.likes.includes(userId);

    if (isLiked) {
      // Unlike
      post.likes = post.likes.filter(id => id.toString() !== userId.toString());
      await post.save();
      res.json({ liked: false, likeCount: post.likes.length });
    } else {
      // Like
      post.likes.push(userId);
      await post.save();

      // Send notification (only if not liking own post)
      if (post.author.toString() !== userId.toString()) {
        await Notification.create({
          sender: userId,
          receiver: post.author,
          type: 'like',
          post: post._id
        });
      }

      res.json({ liked: true, likeCount: post.likes.length });
    }
  } catch (error) {
    console.error('Toggle like error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * GET /api/posts/:id/likes
 * Get list of users who liked a post
 */
exports.getLikes = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('likes', 'name username profilePic');

    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    res.json({ likes: post.likes, count: post.likes.length });
  } catch (error) {
    console.error('Get likes error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * POST /api/posts/:id/share
 * Increment share count for a post
 */
exports.sharePost = async (req, res) => {
  try {
    const post = await Post.findByIdAndUpdate(
      req.params.id,
      { $inc: { shares: 1 } },
      { new: true }
    );

    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    res.json({ shares: post.shares });
  } catch (error) {
    console.error('Share post error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * GET /api/posts/search?q=query
 * Search posts by content
 */
exports.searchPosts = async (req, res) => {
  try {
    const { q } = req.query;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    if (!q || q.trim().length === 0) {
      return res.json({ posts: [] });
    }

    const searchRegex = new RegExp(q.trim(), 'i');

    const posts = await Post.find({ content: searchRegex })
      .populate('author', 'name username profilePic')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json({ posts, page });
  } catch (error) {
    console.error('Search posts error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};
