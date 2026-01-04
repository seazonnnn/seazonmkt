const express = require('express');
const path = require('path');
const db = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get all plugins
router.get('/', (req, res) => {
  try {
    const { category, search, sort, type } = req.query;
    let query = 'SELECT * FROM plugins WHERE 1=1';
    const params = [];

    // Filter by type (plugin, mod, texturepack)
    if (type) {
      query += ' AND type = ?';
      params.push(type);
    } else {
      // Default to plugins only if no type specified
      query += ' AND (type = "plugin" OR type IS NULL)';
    }

    if (category && category !== 'all') {
      query += ' AND category = ?';
      params.push(category);
    }

    if (search) {
      query += ' AND (name LIKE ? OR description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    if (sort === 'downloads') {
      query += ' ORDER BY downloads DESC';
    } else if (sort === 'views') {
      query += ' ORDER BY views DESC';
    } else {
      query += ' ORDER BY created_at DESC';
    }

    const plugins = db.all(query, params);
    
    // Parse images JSON
    const parsedPlugins = plugins.map(p => ({
      ...p,
      images: p.images ? JSON.parse(p.images) : []
    }));

    res.json({ plugins: parsedPlugins });
  } catch (error) {
    console.error('Get plugins error:', error);
    res.status(500).json({ error: 'Failed to fetch plugins' });
  }
});

// Get single plugin
router.get('/:slug', (req, res) => {
  try {
    const plugin = db.get('SELECT * FROM plugins WHERE slug = ?', [req.params.slug]);
    if (!plugin) {
      return res.status(404).json({ error: 'Plugin not found' });
    }

    // Increment views
    db.run('UPDATE plugins SET views = views + 1 WHERE id = ?', [plugin.id]);

    // Get versions
    const versions = db.all('SELECT * FROM plugin_versions WHERE plugin_id = ? ORDER BY created_at DESC', [plugin.id]);

    res.json({
      plugin: {
        ...plugin,
        images: plugin.images ? JSON.parse(plugin.images) : [],
        versions
      }
    });
  } catch (error) {
    console.error('Get plugin error:', error);
    res.status(500).json({ error: 'Failed to fetch plugin' });
  }
});

// Download plugin (requires auth) - redirects to external link
router.post('/:slug/download', authenticateToken, (req, res) => {
  try {
    const { version_id } = req.body;
    const plugin = db.get('SELECT * FROM plugins WHERE slug = ?', [req.params.slug]);
    
    if (!plugin) {
      return res.status(404).json({ error: 'Plugin not found' });
    }

    let version;
    if (version_id) {
      version = db.get('SELECT * FROM plugin_versions WHERE id = ? AND plugin_id = ?', [version_id, plugin.id]);
    } else {
      version = db.get('SELECT * FROM plugin_versions WHERE plugin_id = ? ORDER BY created_at DESC LIMIT 1', [plugin.id]);
    }

    if (!version || !version.download_url) {
      return res.status(404).json({ error: 'No download link found' });
    }

    // Record download
    db.run('INSERT INTO downloads (plugin_id, version_id, user_id) VALUES (?, ?, ?)', [plugin.id, version.id, req.user.id]);
    db.run('UPDATE plugins SET downloads = downloads + 1 WHERE id = ?', [plugin.id]);
    db.run('UPDATE plugin_versions SET downloads = downloads + 1 WHERE id = ?', [version.id]);

    res.json({
      download_url: version.download_url,
      redirect: true
    });
  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({ error: 'Download failed' });
  }
});

// Get categories (from database)
router.get('/meta/categories', (req, res) => {
  try {
    const { type } = req.query;
    let query = 'SELECT * FROM categories';
    const params = [];
    
    if (type) {
      query += ' WHERE type = ?';
      params.push(type);
    }
    query += ' ORDER BY type, sort_order';
    
    const categories = db.all(query, params);
    res.json({ categories });
  } catch (error) {
    // Fallback to default categories if table doesn't exist
    const defaultCategories = [
      { id: 'general', name: 'General', slug: 'general', icon: '⬡', type: 'plugin' },
      { id: 'economy', name: 'Economy', slug: 'economy', icon: '◆', type: 'plugin' },
      { id: 'minigames', name: 'Minigames', slug: 'minigames', icon: '▣', type: 'plugin' },
      { id: 'admin', name: 'Admin Tools', slug: 'admin', icon: '⛊', type: 'plugin' },
      { id: 'chat', name: 'Chat', slug: 'chat', icon: '◉', type: 'plugin' },
      { id: 'world', name: 'World', slug: 'world', icon: '⬢', type: 'plugin' },
      { id: 'mechanics', name: 'Mechanics', slug: 'mechanics', icon: '⚙', type: 'plugin' },
      { id: 'config', name: 'Configs', slug: 'config', icon: '⚡', type: 'plugin' },
      { id: 'fun', name: 'Fun', slug: 'fun', icon: '✦', type: 'plugin' }
    ];
    res.json({ categories: defaultCategories });
  }
});

module.exports = router;
