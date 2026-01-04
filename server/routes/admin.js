const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const { sendDiscordNotification } = require('../utils/discord');

const router = express.Router();

// Ensure upload directories exist
const uploadsDir = path.join(__dirname, '../uploads');
const pluginsDir = path.join(uploadsDir, 'plugins');
const imagesDir = path.join(uploadsDir, 'images');

[uploadsDir, pluginsDir, imagesDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Multer config for plugin files
const pluginStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, pluginsDir),
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

// Multer config for images
const imageStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, imagesDir),
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const uploadPlugin = multer({ storage: pluginStorage });
const uploadImages = multer({ storage: imageStorage });

// Create slug from name
function createSlug(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

// Get admin stats
router.get('/stats', authenticateToken, requireAdmin, (req, res) => {
  try {
    const totalPlugins = db.get('SELECT COUNT(*) as count FROM plugins').count;
    const totalUsers = db.get('SELECT COUNT(*) as count FROM users').count;
    const downloadsResult = db.get('SELECT SUM(downloads) as total FROM plugins');
    const viewsResult = db.get('SELECT SUM(views) as total FROM plugins');
    const totalDownloads = downloadsResult?.total || 0;
    const totalViews = viewsResult?.total || 0;

    res.json({ stats: { totalPlugins, totalUsers, totalDownloads, totalViews } });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// Get all plugins (admin)
router.get('/plugins', authenticateToken, requireAdmin, (req, res) => {
  try {
    const plugins = db.all('SELECT * FROM plugins ORDER BY created_at DESC');
    
    // Get download_url from latest version for each plugin
    const pluginsWithDownload = plugins.map(p => {
      const latestVersion = db.get('SELECT download_url FROM plugin_versions WHERE plugin_id = ? ORDER BY created_at DESC LIMIT 1', [p.id]);
      return { 
        ...p, 
        images: p.images ? JSON.parse(p.images) : [],
        download_url: latestVersion?.download_url || ''
      };
    });
    
    res.json({ plugins: pluginsWithDownload });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch plugins' });
  }
});

// Create plugin
router.post('/plugins', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { name, description, short_description, category, type, price, mc_versions, images, download_url } = req.body;
    const slug = createSlug(name);
    const is_free = !price || price === 0 ? 1 : 0;

    const result = db.run(
      `INSERT INTO plugins (name, slug, description, short_description, category, type, price, is_free, mc_versions, images)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, slug, description, short_description, category || 'general', type || 'plugin', price || 0, is_free, mc_versions, JSON.stringify(images || [])]
    );

    const plugin = db.get('SELECT * FROM plugins WHERE id = ?', [result.lastInsertRowid]);

    // Create initial version if download_url provided
    if (download_url) {
      db.run(
        `INSERT INTO plugin_versions (plugin_id, version, changelog, update_type, download_url)
         VALUES (?, ?, ?, ?, ?)`,
        [plugin.id, '1.0.0', 'Initial release', 'major', download_url]
      );
      
      // Send Discord notification
      const { sendDiscordNotification } = require('../utils/discord');
      await sendDiscordNotification(plugin, '1.0.0', 'major', 'Initial release');
    }

    res.json({ plugin: { ...plugin, images: plugin.images ? JSON.parse(plugin.images) : [] } });
  } catch (error) {
    console.error('Create plugin error:', error);
    res.status(500).json({ error: 'Failed to create plugin' });
  }
});

// Update plugin
router.put('/plugins/:id', authenticateToken, requireAdmin, (req, res) => {
  try {
    const { name, description, short_description, category, type, price, mc_versions, images, download_url } = req.body;
    const is_free = !price || price === 0 ? 1 : 0;

    db.run(
      `UPDATE plugins SET name = ?, description = ?, short_description = ?, category = ?, type = ?,
       price = ?, is_free = ?, mc_versions = ?, images = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [name, description, short_description, category, type || 'plugin', price || 0, is_free, mc_versions, JSON.stringify(images || []), req.params.id]
    );

    // Update or create latest version's download_url
    if (download_url) {
      const latestVersion = db.get('SELECT * FROM plugin_versions WHERE plugin_id = ? ORDER BY created_at DESC LIMIT 1', [req.params.id]);
      if (latestVersion) {
        db.run('UPDATE plugin_versions SET download_url = ? WHERE id = ?', [download_url, latestVersion.id]);
      } else {
        // Create initial version if none exists
        const plugin = db.get('SELECT current_version FROM plugins WHERE id = ?', [req.params.id]);
        db.run(
          `INSERT INTO plugin_versions (plugin_id, version, changelog, update_type, download_url)
           VALUES (?, ?, ?, ?, ?)`,
          [req.params.id, plugin?.current_version || '1.0.0', 'Initial release', 'major', download_url]
        );
      }
    }

    const plugin = db.get('SELECT * FROM plugins WHERE id = ?', [req.params.id]);
    
    // Get latest version's download_url
    const latestVersion = db.get('SELECT download_url FROM plugin_versions WHERE plugin_id = ? ORDER BY created_at DESC LIMIT 1', [req.params.id]);
    
    res.json({ 
      plugin: { 
        ...plugin, 
        images: plugin.images ? JSON.parse(plugin.images) : [],
        download_url: latestVersion?.download_url || ''
      } 
    });
  } catch (error) {
    console.error('Update plugin error:', error);
    res.status(500).json({ error: 'Failed to update plugin' });
  }
});

// Delete plugin
router.delete('/plugins/:id', authenticateToken, requireAdmin, (req, res) => {
  try {
    db.run('DELETE FROM plugin_versions WHERE plugin_id = ?', [req.params.id]);
    db.run('DELETE FROM downloads WHERE plugin_id = ?', [req.params.id]);
    db.run('DELETE FROM plugins WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete plugin' });
  }
});

// Add plugin version with download link
router.post('/plugins/:id/versions', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { version, changelog, update_type, download_url } = req.body;
    const plugin = db.get('SELECT * FROM plugins WHERE id = ?', [req.params.id]);
    
    if (!plugin) {
      return res.status(404).json({ error: 'Plugin not found' });
    }

    const result = db.run(
      `INSERT INTO plugin_versions (plugin_id, version, changelog, update_type, download_url)
       VALUES (?, ?, ?, ?, ?)`,
      [plugin.id, version, changelog, update_type || 'patch', download_url]
    );

    // Update plugin current version
    db.run('UPDATE plugins SET current_version = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [version, plugin.id]);

    // Send Discord notification
    await sendDiscordNotification(plugin, version, update_type, changelog);

    const versionData = db.get('SELECT * FROM plugin_versions WHERE id = ?', [result.lastInsertRowid]);
    res.json({ version: versionData });
  } catch (error) {
    console.error('Add version error:', error);
    res.status(500).json({ error: 'Failed to add version' });
  }
});

// Upload image
router.post('/upload/image', authenticateToken, requireAdmin, uploadImages.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image uploaded' });
    }
    res.json({ url: `/uploads/images/${req.file.filename}` });
  } catch (error) {
    res.status(500).json({ error: 'Failed to upload image' });
  }
});

// Get webhook URL
router.get('/webhook', authenticateToken, requireAdmin, (req, res) => {
  try {
    const setting = db.get('SELECT value FROM settings WHERE key = ?', ['discord_webhook']);
    res.json({ webhook_url: setting?.value || '' });
  } catch (error) {
    res.json({ webhook_url: '' });
  }
});

// Save webhook URL
router.post('/webhook', authenticateToken, requireAdmin, (req, res) => {
  try {
    const { webhook_url } = req.body;
    const existing = db.get('SELECT id FROM settings WHERE key = ?', ['discord_webhook']);
    if (existing) {
      db.run('UPDATE settings SET value = ? WHERE key = ?', [webhook_url, 'discord_webhook']);
    } else {
      db.run('INSERT INTO settings (key, value) VALUES (?, ?)', ['discord_webhook', webhook_url]);
    }
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save webhook' });
  }
});

// Test webhook
router.post('/webhook/test', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { sendDiscordNotification } = require('../utils/discord');
    
    // Create a test plugin object
    const testPlugin = {
      name: 'Test Plugin',
      slug: 'test-plugin',
      type: 'plugin',
      short_description: 'This is a test notification from Seazon Studio!',
      category: 'general',
      price: 0,
      is_free: 1,
      mc_versions: '1.20.x',
      downloads: 0,
      images: '[]'
    };
    
    await sendDiscordNotification(testPlugin, '1.0.0', 'major', 'Testing webhook connection');
    
    res.json({ success: true, message: 'Test notification sent! Check your Discord channel.' });
  } catch (error) {
    console.error('Test webhook error:', error);
    res.status(500).json({ error: 'Failed to send test notification: ' + error.message });
  }
});

// Get all users
router.get('/users', authenticateToken, requireAdmin, (req, res) => {
  try {
    const users = db.all('SELECT id, username, email, is_admin, created_at FROM users ORDER BY created_at DESC');
    res.json({ users });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Get categories
router.get('/categories', authenticateToken, requireAdmin, (req, res) => {
  try {
    const categories = db.all('SELECT * FROM categories ORDER BY type, sort_order');
    res.json({ categories });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// Add category
router.post('/categories', authenticateToken, requireAdmin, (req, res) => {
  try {
    const { name, slug, icon, type } = req.body;
    const maxOrder = db.get('SELECT MAX(sort_order) as max FROM categories WHERE type = ?', [type]);
    const sortOrder = (maxOrder?.max || 0) + 1;
    
    const result = db.run(
      'INSERT INTO categories (name, slug, icon, type, sort_order) VALUES (?, ?, ?, ?, ?)',
      [name, slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), icon || '◈', type || 'plugin', sortOrder]
    );
    
    const category = db.get('SELECT * FROM categories WHERE id = ?', [result.lastInsertRowid]);
    res.json({ category });
  } catch (error) {
    res.status(500).json({ error: 'Failed to add category' });
  }
});

// Update category
router.put('/categories/:id', authenticateToken, requireAdmin, (req, res) => {
  try {
    const { name, slug, icon } = req.body;
    db.run('UPDATE categories SET name = ?, slug = ?, icon = ? WHERE id = ?', [name, slug, icon, req.params.id]);
    const category = db.get('SELECT * FROM categories WHERE id = ?', [req.params.id]);
    res.json({ category });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update category' });
  }
});

// Delete category
router.delete('/categories/:id', authenticateToken, requireAdmin, (req, res) => {
  try {
    db.run('DELETE FROM categories WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete category' });
  }
});

module.exports = router;
