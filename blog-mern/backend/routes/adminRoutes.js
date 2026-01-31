const express = require('express');
const User = require('../models/user');
const Post = require('../models/post');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// First-time setup: promote current user to admin if no admins exist
router.post('/bootstrap', authMiddleware, async (req, res) => {
  try {
    const adminCount = await User.countDocuments({ role: 'admin' });
    if (adminCount > 0) {
      return res.status(400).json({ message: 'Admin already exists' });
    }

    const updated = await User.findByIdAndUpdate(
      req.user.id,
      { role: 'admin' },
      { new: true, select: 'name email role' }
    );

    if (!updated) return res.status(404).json({ message: 'User not found' });
    res.json({ message: 'You are now an admin', user: updated });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get all users (admin only)
router.get('/users', authMiddleware, authMiddleware.requireAdmin, async (req, res) => {
  try {
    const users = await User.find().select('-password');
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update user role (admin only)
router.put('/users/:id/role', authMiddleware, authMiddleware.requireAdmin, async (req, res) => {
  try {
    const { role } = req.body;
    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }
    
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete user (admin only)
router.delete('/users/:id', authMiddleware, authMiddleware.requireAdmin, async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    // Also delete all posts by this user
    await Post.deleteMany({ author: req.params.id });
    
    res.json({ message: 'User and their posts deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get all posts (admin only)
router.get('/posts', authMiddleware, authMiddleware.requireAdmin, async (req, res) => {
  try {
    const posts = await Post.find().populate('author', 'name email');
    res.json(posts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete any post (admin only)
router.delete('/posts/:id', authMiddleware, authMiddleware.requireAdmin, async (req, res) => {
  try {
    const post = await Post.findByIdAndDelete(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    
    res.json({ message: 'Post deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get admin stats
router.get('/stats', authMiddleware, authMiddleware.requireAdmin, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalPosts = await Post.countDocuments();
    const adminUsers = await User.countDocuments({ role: 'admin' });
    
    res.json({
      totalUsers,
      totalPosts,
      adminUsers,
      regularUsers: totalUsers - adminUsers
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;