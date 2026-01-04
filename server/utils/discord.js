const DISCORD_INVITE = 'https://discord.gg/z3feKTKbdT';

async function sendDiscordNotification(plugin, version, updateType, changelog) {
  const db = require('../database');
  
  let webhookUrl = process.env.DISCORD_WEBHOOK_URL;
  
  try {
    const setting = db.get('SELECT value FROM settings WHERE key = ?', ['discord_webhook']);
    if (setting?.value) {
      webhookUrl = setting.value;
    }
  } catch (e) {
    console.log('Could not get webhook from DB:', e.message);
  }
  
  if (!webhookUrl) {
    console.log('⚠️ Discord webhook not configured, skipping notification');
    return;
  }

  console.log('📤 Sending Discord notification...');

  const siteUrl = process.env.SITE_URL || 'http://localhost:3000';
  
  const typePaths = {
    plugin: 'plugins',
    mod: 'mods',
    texturepack: 'texturepacks'
  };
  const urlPath = typePaths[plugin.type] || 'plugins';
  const productUrl = `${siteUrl}/${urlPath}/${plugin.slug}`;

  // Get image URL
  let imageUrl = null;
  if (plugin.images) {
    try {
      const images = typeof plugin.images === 'string' ? JSON.parse(plugin.images) : plugin.images;
      if (images && images.length > 0) {
        imageUrl = images[0].startsWith('http') ? images[0] : `${siteUrl}${images[0]}`;
      }
    } catch (e) {}
  }

  // Simple clean embed like the reference image
  const embed = {
    author: {
      name: 'Seazon Studio',
      icon_url: `${siteUrl}/logo.jpg`
    },
    title: changelog ? `${plugin.name} - v${version}` : plugin.name,
    url: productUrl,
    description: changelog || plugin.short_description || plugin.description?.substring(0, 200) || '',
    color: 0x3b82f6, // Blue color
    image: imageUrl ? { url: imageUrl } : undefined,
    timestamp: new Date().toISOString()
  };

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'Seazon Studio',
        avatar_url: `${siteUrl}/logo.jpg`,
        embeds: [embed]
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Discord webhook failed:', response.status, errorText);
    } else {
      console.log('✅ Discord notification sent!');
    }
  } catch (error) {
    console.error('❌ Discord webhook error:', error.message);
  }
}

module.exports = { sendDiscordNotification, DISCORD_INVITE };
