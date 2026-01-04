/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    // In production, API routes are on same server
    // In development, proxy to port 3001
    const apiUrl = process.env.NODE_ENV === 'production' 
      ? '' 
      : 'http://localhost:3001';
    
    return [
      {
        source: '/api/:path*',
        destination: `${apiUrl}/api/:path*`
      },
      {
        source: '/uploads/:path*',
        destination: `${apiUrl}/uploads/:path*`
      }
    ];
  }
};

module.exports = nextConfig;
