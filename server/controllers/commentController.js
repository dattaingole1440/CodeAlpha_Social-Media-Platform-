/**
 * ConnectHub — Comment Controller
 * Handles comments on posts with nested reply support.
 */

const Comment = require('../models/Comment');
const Post = require('../models/Post');
const Notification = require('../models/Notification');

/**
 * POST /api/comments/:postId
 * Add a comment to a post
 */
exports.addComment = async (req, res) => {
  try {
    const { text } = req.body;
    const { postId } = req.params;

    if (!text || text.trim().length === 0) {
      return res.status(400).json({ error: 'Comment text is required.' });
    }

    if (text.length > 1000) {
      return res.status(400).json({ error: 'Comment cannot exceed 1000 characters.' });
    }

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    const comment = await Comment.create({
      post: postId,
      user: req.user._id,
      text: text.trim()
    });

    // Update post comment count
    await Post.findByIdAndUpdate(postId, { $inc: { commentCount: 1 } });

    // Send notification (only if not commenting on own post)
    if (post.author.toString() !== req.user._id.toString()) {
      await Notification.create({
        sender: req.user._id,
        receiver: post.author,
        type: 'comment',
        post: postId
      });
    }

    // Populate user details
    await comment.populate('user', 'name username profilePic');

    res.status(201).json({ comment });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * GET /api/comments/:postId
 * Get all top-level comments for a post
 */
exports.getComments = async (req, res) => {
  try {
    const { postId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const comments = await Comment.find({
      post: postId,
      parentComment: null
    })
      .populate('user', 'name username profilePic')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Get reply counts for each comment
    const commentsWithReplies = await Promise.all(
      comments.map(async (comment) => {
        const replyCount = await Comment.countDocuments({ parentComment: comment._id });
        return { ...comment.toObject(), replyCount };
      })
    );

    const total = await Comment.countDocuments({ post: postId, parentComment: null });

    res.json({
      comments: commentsWithReplies,
      page,
      hasMore: skip + comments.length < total
    });
  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * PUT /api/comments/:id
 * Edit a comment (only by author)
 */
exports.updateComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return res.status(404).json({ error: 'Comment not found.' });
    }

    if (comment.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'You can only edit your own comments.' });
    }

    const { text } = req.body;
    if (!text || text.trim().length === 0) {
      return res.status(400).json({ error: 'Comment text is required.' });
    }

    if (text.length > 1000) {
      return res.status(400).json({ error: 'Comment cannot exceed 1000 characters.' });
    }

    comment.text = text.trim();
    await comment.save();
    await comment.populate('user', 'name username profilePic');

    res.json({ comment });
  } catch (error) {
    console.error('Update comment error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * DELETE /api/comments/:id
 * Delete a comment (by author or admin)
 */
exports.deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return res.status(404).json({ error: 'Comment not found.' });
    }

    if (comment.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'You can only delete your own comments.' });
    }

    // Count this comment + its replies
    const replyCount = await Comment.countDocuments({ parentComment: comment._id });
    const totalToRemove = 1 + replyCount;

    // Delete replies
    await Comment.deleteMany({ parentComment: comment._id });

    // Delete the comment
    await Comment.findByIdAndDelete(comment._id);

    // Update post comment count
    await Post.findByIdAndUpdate(comment.post, { $inc: { commentCount: -totalToRemove } });

    res.json({ message: 'Comment deleted successfully.' });
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * POST /api/comments/:id/reply
 * Add a nested reply to a comment
 */
exports.addReply = async (req, res) => {
  try {
    const parentComment = await Comment.findById(req.params.id);

    if (!parentComment) {
      return res.status(404).json({ error: 'Parent comment not found.' });
    }

    const { text } = req.body;
    if (!text || text.trim().length === 0) {
      return res.status(400).json({ error: 'Reply text is required.' });
    }

    if (text.length > 1000) {
      return res.status(400).json({ error: 'Reply cannot exceed 1000 characters.' });
    }

    const reply = await Comment.create({
      post: parentComment.post,
      user: req.user._id,
      text: text.trim(),
      parentComment: parentComment._id
    });

    // Update post comment count
    await Post.findByIdAndUpdate(parentComment.post, { $inc: { commentCount: 1 } });

    // Send notification to parent comment author
    if (parentComment.user.toString() !== req.user._id.toString()) {
      await Notification.create({
        sender: req.user._id,
        receiver: parentComment.user,
        type: 'reply',
        post: parentComment.post
      });
    }

    await reply.populate('user', 'name username profilePic');

    res.status(201).json({ reply });
  } catch (error) {
    console.error('Add reply error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * GET /api/comments/:id/replies
 * Get replies for a specific comment
 */
exports.getReplies = async (req, res) => {
  try {
    const replies = await Comment.find({ parentComment: req.params.id })
      .populate('user', 'name username profilePic')
      .sort({ createdAt: 1 });

    res.json({ replies });
  } catch (error) {
    console.error('Get replies error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};
