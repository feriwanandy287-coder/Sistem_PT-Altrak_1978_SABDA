/** @type {import('next').NextConfig} */

const isDev = process.env.NODE_ENV !== 'production';

function validateApiUrl() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (!isDev && !apiUrl) {
    throw new Error(
      'FATAL: NEXT_PUBLIC_API_URL harus diset pada build production. ' +
      'Jangan membangun bundle static tanpa backend API. Set env NEXT_PUBLIC_API_URL sebelum menjalankan npm run build.'
    );
  }

  if (apiUrl && !/^https?:\/\//i.test(apiUrl)) {
    throw new Error('FATAL: NEXT_PUBLIC_API_URL harus merupakan URL absolut yang valid (http:// atau https://).');
  }
}

validateApiUrl();

// Alamat Go backend. Saat development bisa mengarah ke localhost,
// sedangkan production export bisa mengarah ke backend terpisah lewat env.
const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

const nextConfig = {
  // Di production: generate static HTML/CSS/JS ke folder ./out
  // Di development: jalankan sebagai Next.js dev server (hot reload)
  output: isDev ? undefined : 'export',

  // Lebih aman untuk static hosting seperti cPanel Apache.
  trailingSlash: true,

  images: {
    // Wajib true untuk static export (tidak ada Next.js Image Optimization server)
    unoptimized: true,
  },

  // rewrites() TIDAK kompatibel dengan output:'export'.
  // Hanya aktifkan saat development, di mana Next.js berjalan sebagai server
  // dan perlu mem-proxy request /api/* ke Go backend di port 8080.
  // Di production static export, semua request API harus menggunakan NEXT_PUBLIC_API_URL
  // agar mengarah ke backend domain terpisah seperti https://api.altrak1978.web.id.
  // Jika NEXT_PUBLIC_API_URL tidak diset saat build, aplikasi tidak akan dapat mengakses API.
  ...(isDev && {
    async rewrites() {
      return [
        {
          source: '/api/:path*',
          destination: `${BACKEND_URL}/api/:path*`,
        },
        {
          source: '/ws',
          destination: `${BACKEND_URL}/ws`,
        },
      ];
    },
  }),
};

module.exports = nextConfig;
