# Seazon Studio - Minecraft Marketplace

A modern Minecraft plugin, mod, and texture pack marketplace built with Next.js and Express.js.

![Seazon Studio](public/logo.jpg)

## Features

- 🎮 **Plugin/Mod/Texture Pack Marketplace** - Browse and download Minecraft resources
- 🔐 **User Authentication** - Register, login, Google Sign-In, password reset
- 👑 **Admin Panel** - Manage products, categories, users, and settings
- 📊 **Download Tracking** - Track downloads and views
- 🔔 **Discord Webhooks** - Auto-notify on new uploads
- 🎨 **Modern Dark Theme** - Beautiful UI with smooth animations
- 💎 **Premium Support** - Discord integration for premium purchases

## Tech Stack

- **Frontend**: Next.js 14, React, Pure CSS
- **Backend**: Express.js, sql.js (SQLite)
- **Auth**: JWT, Google OAuth
- **File Storage**: Local uploads with link support

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and update:

```env
JWT_SECRET=your-secret-key-here
DISCORD_WEBHOOK_URL=your-discord-webhook-url
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-google-client-id
SITE_URL=http://localhost:3000
```

### 3. Run Development Server

```bash
npm run dev
```

This starts:
- Next.js frontend on `http://localhost:3000`
- Express API server on `http://localhost:3001`

## Admin Access

Default admin credentials:
- **Username**: `admin`
- **Password**: `admin123`

Access admin panel at `/admin`

## Project Structure

```
├── app/                    # Next.js frontend
│   ├── admin/             # Admin panel
│   ├── components/        # React components
│   ├── context/           # Auth context
│   ├── mods/              # Mods pages
│   ├── plugins/           # Plugins pages
│   ├── texturepacks/      # Texture packs pages
│   ├── reset-password/    # Password reset
│   ├── globals.css        # Global styles
│   ├── layout.js          # Root layout
│   └── page.js            # Home page
├── server/                 # Express backend
│   ├── middleware/        # Auth middleware
│   ├── routes/            # API routes
│   ├── utils/             # Discord webhook
│   ├── uploads/           # File uploads
│   ├── database.js        # Database setup
│   └── index.js           # Server entry
├── public/                 # Static assets
└── package.json
```

## API Endpoints

### Auth
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login user
- `POST /api/auth/google` - Google sign-in
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password

### Plugins/Mods/Texturepacks
- `GET /api/plugins` - List all resources
- `GET /api/plugins/:slug` - Get single resource
- `POST /api/plugins/:slug/download` - Download resource

### Admin
- `GET /api/admin/stats` - Dashboard stats
- `POST /api/admin/plugins` - Create resource
- `PUT /api/admin/plugins/:id` - Update resource
- `DELETE /api/admin/plugins/:id` - Delete resource
- `GET /api/admin/categories` - List categories
- `POST /api/admin/categories` - Create category

## Discord Integration

1. Create a webhook in your Discord server
2. Add the webhook URL to `.env`
3. New uploads will auto-post to Discord

## Premium Purchases

Premium plugins redirect users to Discord to create a ticket for purchase.

## Links

- Discord: https://discord.gg/z3feKTKbdT
- Portfolio: https://seazon.netlify.app/

## License

MIT License - Made by Seazon
