/**
 * ConnectHub — Admin Controller
 * Handles admin dashboard stats, user/post/comment management.
 */

const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Notification = require('../models/Notification');

/**
 * GET /api/admin/stats
 * Get dashboard statistics
 */
exports.getStats = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const thisWeek = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    // Total counts
    const totalUsers = await User.countDocuments();
    const totalPosts = await Post.countDocuments();
    const totalComments = await Comment.countDocuments();

    // Today counts
    const newUsersToday = await User.countDocuments({ createdAt: { $gte: today } });
    const newPostsToday = await Post.countDocuments({ createdAt: { $gte: today } });

    // This week counts
    const newUsersThisWeek = await User.countDocuments({ createdAt: { $gte: thisWeek } });
    const newPostsThisWeek = await Post.countDocuments({ createdAt: { $gte: thisWeek } });

    // This month counts
    const newUsersThisMonth = await User.countDocuments({ createdAt: { $gte: thisMonth } });
    const newPostsThisMonth = await Post.countDocuments({ createdAt: { $gte: thisMonth } });

    // Recent activity - last 7 days user signups by day
    const userGrowth = await User.aggregate([
      { $match: { createdAt: { $gte: thisWeek } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      totalUsers,
      totalPosts,
      totalComments,
      newUsersToday,
      newPostsToday,
      newUsersThisWeek,
      newPostsThisWeek,
      newUsersThisMonth,
      newPostsThisMonth,
      userGrowth
    });
  } catch (error) {
    console.error('Get admin stats error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * GET /api/admin/users?page=1&limit=20&search=
 * Get all users (paginated, searchable)
 */
exports.getUsers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const search = req.query.search || '';

    let query = {};
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      query = {
        $or: [{ name: searchRegex }, { username: searchRegex }, { email: searchRegex }]
      };
    }

    const users = await User.find(query)
      .select('name username email profilePic role followers following createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await User.countDocuments(query);

    res.json({
      users,
      page,
      totalPages: Math.ceil(total / limit),
      total
    });
  } catch (error) {
    console.error('Admin get users error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * DELETE /api/admin/users/:id
 * Delete a user and all their content
 */
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    if (user.role === 'admin') {
      return res.status(400).json({ error: 'Cannot delete admin accounts.' });
    }

    // Delete user's posts, comments, notifications
    await Post.deleteMany({ author: user._id });
    await Comment.deleteMany({ user: user._id });
    await Notification.deleteMany({ $or: [{ sender: user._id }, { receiver: user._id }] });

    // Remove from followers/following lists
    await User.updateMany(
      { followers: user._id },
      { $pull: { followers: user._id } }
    );
    await User.updateMany(
      { following: user._id },
      { $pull: { following: user._id } }
    );

    await User.findByIdAndDelete(user._id);

    res.json({ message: 'User and all associated content deleted.' });
  } catch (error) {
    console.error('Admin delete user error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * PUT /api/admin/users/:id/role
 * Change a user's role
 */
exports.changeUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role. Must be "user" or "admin".' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select('name username email role');

    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    res.json({ user, message: `User role updated to ${role}.` });
  } catch (error) {
    console.error('Change user role error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * GET /api/admin/posts?page=1&limit=20
 * Get all posts (paginated)
 */
exports.getPosts = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const posts = await Post.find()
      .populate('author', 'name username profilePic')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Post.countDocuments();

    res.json({
      posts,
      page,
      totalPages: Math.ceil(total / limit),
      total
    });
  } catch (error) {
    console.error('Admin get posts error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * DELETE /api/admin/posts/:id
 * Delete a post (admin only)
 */
exports.deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    await Comment.deleteMany({ post: post._id });
    await Notification.deleteMany({ post: post._id });
    await Post.findByIdAndDelete(post._id);

    res.json({ message: 'Post deleted successfully.' });
  } catch (error) {
    console.error('Admin delete post error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * GET /api/admin/comments?page=1&limit=20
 * Get all comments (paginated)
 */
exports.getComments = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const comments = await Comment.find()
      .populate('user', 'name username profilePic')
      .populate('post', 'content')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Comment.countDocuments();

    res.json({
      comments,
      page,
      totalPages: Math.ceil(total / limit),
      total
    });
  } catch (error) {
    console.error('Admin get comments error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * DELETE /api/admin/comments/:id
 * Delete a comment (admin only)
 */
exports.deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found.' });
    }

    // Delete replies too
    const replyCount = await Comment.countDocuments({ parentComment: comment._id });
    await Comment.deleteMany({ parentComment: comment._id });
    await Comment.findByIdAndDelete(comment._id);

    // Update post comment count
    await Post.findByIdAndUpdate(comment.post, { $inc: { commentCount: -(1 + replyCount) } });

    res.json({ message: 'Comment deleted successfully.' });
  } catch (error) {
    console.error('Admin delete comment error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};
