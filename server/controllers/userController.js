/**
 * ConnectHub — User Controller
 * Handles user profiles, follow/unfollow, search, and suggested users.
 */

const User = require('../models/User');
const Post = require('../models/Post');
const Notification = require('../models/Notification');
const fs = require('fs');
const path = require('path');

/**
 * GET /api/users/:username
 * Get user profile by username
 */
exports.getUserProfile = async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username })
      .populate('followers', 'name username profilePic')
      .populate('following', 'name username profilePic');

    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    // Get post count
    const postCount = await Post.countDocuments({ author: user._id });

    res.json({
      user: {
        _id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        profilePic: user.profilePic,
        coverPhoto: user.coverPhoto,
        bio: user.bio,
        location: user.location,
        website: user.website,
        followers: user.followers,
        following: user.following,
        followersCount: user.followers.length,
        followingCount: user.following.length,
        postCount,
        role: user.role,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * PUT /api/users/profile
 * Update own profile
 */
exports.updateProfile = async (req, res) => {
  try {
    const { name, bio, location, website } = req.body;
    const updates = {};

    if (name !== undefined) {
      if (name.length < 2 || name.length > 50) {
        return res.status(400).json({ error: 'Name must be 2-50 characters.' });
      }
      updates.name = name;
    }
    if (bio !== undefined) {
      if (bio.length > 160) {
        return res.status(400).json({ error: 'Bio cannot exceed 160 characters.' });
      }
      updates.bio = bio;
    }
    if (location !== undefined) updates.location = location.substring(0, 100);
    if (website !== undefined) updates.website = website.substring(0, 200);

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true
    });

    res.json({ user });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * PUT /api/users/profile-pic
 * Upload/update profile picture
 */
exports.updateProfilePic = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please upload an image.' });
    }

    // Delete old profile pic if exists
    const currentUser = await User.findById(req.user._id);
    if (currentUser.profilePic) {
      const oldPath = path.join(__dirname, '..', '..', currentUser.profilePic);
      if (fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
      }
    }

    const imageUrl = `/uploads/${req.file.filename}`;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { profilePic: imageUrl },
      { new: true }
    );

    res.json({ user, profilePic: imageUrl });
  } catch (error) {
    console.error('Update profile pic error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * PUT /api/users/cover-photo
 * Upload/update cover photo
 */
exports.updateCoverPhoto = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please upload an image.' });
    }

    // Delete old cover photo if exists
    const currentUser = await User.findById(req.user._id);
    if (currentUser.coverPhoto) {
      const oldPath = path.join(__dirname, '..', '..', currentUser.coverPhoto);
      if (fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
      }
    }

    const imageUrl = `/uploads/${req.file.filename}`;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { coverPhoto: imageUrl },
      { new: true }
    );

    res.json({ user, coverPhoto: imageUrl });
  } catch (error) {
    console.error('Update cover photo error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * POST /api/users/:id/follow
 * Toggle follow/unfollow a user
 */
exports.toggleFollow = async (req, res) => {
  try {
    const targetUserId = req.params.id;
    const currentUserId = req.user._id;

    if (targetUserId === currentUserId.toString()) {
      return res.status(400).json({ error: 'You cannot follow yourself.' });
    }

    const targetUser = await User.findById(targetUserId);
    if (!targetUser) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const isFollowing = targetUser.followers.includes(currentUserId);

    if (isFollowing) {
      // Unfollow
      await User.findByIdAndUpdate(targetUserId, { $pull: { followers: currentUserId } });
      await User.findByIdAndUpdate(currentUserId, { $pull: { following: targetUserId } });

      res.json({ followed: false, message: `Unfollowed @${targetUser.username}` });
    } else {
      // Follow
      await User.findByIdAndUpdate(targetUserId, { $addToSet: { followers: currentUserId } });
      await User.findByIdAndUpdate(currentUserId, { $addToSet: { following: targetUserId } });

      // Create notification
      await Notification.create({
        sender: currentUserId,
        receiver: targetUserId,
        type: 'follow'
      });

      res.json({ followed: true, message: `Following @${targetUser.username}` });
    }
  } catch (error) {
    console.error('Toggle follow error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * GET /api/users/:id/followers
 * Get user's followers list
 */
exports.getFollowers = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .populate('followers', 'name username profilePic bio');

    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    res.json({ followers: user.followers });
  } catch (error) {
    console.error('Get followers error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * GET /api/users/:id/following
 * Get user's following list
 */
exports.getFollowing = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .populate('following', 'name username profilePic bio');

    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    res.json({ following: user.following });
  } catch (error) {
    console.error('Get following error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * GET /api/users/suggested
 * Get suggested users to follow (users not already followed)
 */
exports.getSuggestedUsers = async (req, res) => {
  try {
    const currentUser = await User.findById(req.user._id);
    const excludeIds = [...currentUser.following, currentUser._id];

    const suggestedUsers = await User.find({
      _id: { $nin: excludeIds }
    })
      .select('name username profilePic bio followers')
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({ users: suggestedUsers });
  } catch (error) {
    console.error('Get suggested users error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};

/**
 * GET /api/users/search?q=query
 * Search users by name or username
 */
exports.searchUsers = async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || q.trim().length === 0) {
      return res.json({ users: [] });
    }

    const searchRegex = new RegExp(q.trim(), 'i');

    const users = await User.find({
      $or: [
        { username: searchRegex },
        { name: searchRegex }
      ]
    })
      .select('name username profilePic bio followers')
      .limit(20);

    res.json({ users });
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({ error: 'Server error.' });
  }
};
