// Lets the admin panel show media served from the bucket / CDN (S3_PUBLIC_URL).
const mediaOrigins = (env) => {
  const urls = [env('S3_PUBLIC_URL', ''), env('S3_ENDPOINT', '')].filter(Boolean);
  return urls.flatMap((u) => {
    try {
      return [new URL(u).origin];
    } catch {
      return [];
    }
  });
};

module.exports = ({ env }) => [
  'strapi::logger',
  'strapi::errors',
  {
    name: 'strapi::security',
    config: {
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'connect-src': ["'self'", 'https:'],
          'img-src': ["'self'", 'data:', 'blob:', 'market-assets.strapi.io', ...mediaOrigins(env)],
          'media-src': ["'self'", 'data:', 'blob:', ...mediaOrigins(env)],
          upgradeInsecureRequests: null,
        },
      },
    },
  },
  {
    name: 'strapi::cors',
    config: {
      // Comma-separated list, e.g. https://aljute.sa,https://www.aljute.sa
      origin: env.array('CORS_ORIGINS', ['http://localhost:3000']),
      credentials: true,
    },
  },
  'strapi::poweredBy',
  'strapi::query',
  'strapi::body',
  'strapi::session',
  'strapi::favicon',
  'strapi::public',
];
