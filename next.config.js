/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      // proxy join requests

      // api/auth/login
      {
        source: "/api/auth/:path*",
        // destination: "https://pool-3k3v.onrender.com/api/auth/:path*",
        destination:"https://pool-sql.onrender.com/api/auth/:path*"
      }
      ,
      { source: "/api/wallet-auth/:path*", 
        // destination: "https://pool-3k3v.onrender.com/api/wallet-auth/:path*" 
        destination: "https://pool-sql.onrender.com/api/wallet/:path*"
      },

      {
        source: "/api/pools/:id/join",
        // destination: "https://pool-3k3v.onrender.com/pools/:id/join",
        destination: "https://pool-sql.onrender.com/api/pools/:id/join",
      },

      {
        source: "/api/dashboard/index",
        // destination: "https://pool-3k3v.onrender.com/api/dashboard/index",
        destination: "https://pool-sql.onrender.com/api/dashboard/index",
      },
      // optional catch-all for other pool endpoints
      {
        source: "/api/pools/:path*",
        // destination: "https://pool-3k3v.onrender.com/pools/:path*",
        destination: "https://pool-sql.onrender.com/api/pools/:path*",
      },
       {
        source: "/api/pools/me/list",
        // destination: "https://pool-3k3v.onrender.com/pools/me/list",
        destination: "https://pool-sql.onrender.com/api/pools/me/list",
      },
      { source: "/api/pools/:instanceId/hierarchy", 
        // destination: "https://pool-3k3v.onrender.com/pools/:instanceId/hierarchy" 
        destination: "https://pool-sql.onrender.com/pools/:instanceId/hierarchy"
      },

      {
        source: "/api/pools/verify/payment",
        // destination: "https://pool-3k3v.onrender.com/api/verify/:path*",
        destination: "https://pool-sql.onrender.com/api/pools/verify/:path*",
      },
     {
        source: "/api/user/history",
        destination: "https://pool-sql.onrender.com/api/user/history",
      },
    ]
  },
}

module.exports = nextConfig
