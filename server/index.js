require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Initialize database first, then load routes
async function startServer() {
  await db.initialize();
  
  // Routes (loaded after db init)
  const authRoutes = require('./routes/auth');
  const pluginRoutes = require('./routes/plugins');
  const adminRoutes = require('./routes/admin');
  
  app.use('/api/auth', authRoutes);
  app.use('/api/plugins', pluginRoutes);
  app.use('/api/admin', adminRoutes);

  // Serve Next.js static files in production
  if (process.env.NODE_ENV === 'production') {
    const nextBuildPath = path.join(__dirname, '../.next');
    const publicPath = path.join(__dirname, '../public');
    
    // Serve static files from .next/static
    app.use('/_next', express.static(path.join(nextBuildPath, 'static')));
    
    // Serve public folder
    app.use(express.static(publicPath));
    
    // Serve Next.js pages
    const next = require('next');
    const nextApp = next({ dev: false, dir: path.join(__dirname, '..') });
    const handle = nextApp.getRequestHandler();
    
    await nextApp.prepare();
    
    app.all('*', (req, res) => {
      return handle(req, res);
    });
  }

  app.listen(PORT, () => {
    console.log(`🚀 Seazon Studio running on port ${PORT}`);
  });
}

startServer().catch(console.error);
