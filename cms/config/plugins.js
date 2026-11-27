const allowedMediaTypes = ['image/*', 'video/*', 'application/pdf'];

const deniedTypes = [
  'image/svg+xml',
  'application/vnd.microsoft.portable-executable',
  'application/x-msdownload',
  'application/x-msdos-program',
  'application/x-executable',
  'application/x-dosexec',
  'application/x-sh',
  'text/x-shellscript',
  'application/x-mach-binary',
];

module.exports = ({ env }) => ({
  'users-permissions': {
    config: {
      jwtManagement: 'refresh',
      // The Next.js storefront talks to Strapi server-to-server and keeps the tokens in its own
      // httpOnly cookies, so Strapi returns the refresh token in the response body.
      sessions: {
        httpOnly: false,
      },
      // Extra fields accepted by POST /api/auth/local/register.
      // accountType: customer | supplier | tailor (see src/bootstrap/user-lifecycle.js)
      register: {
        allowedFields: ['fullName', 'phone', 'accountType', 'businessName', 'preferredLocale'],
      },
      ratelimit: { interval: 60000, max: 10 },
    },
  },
  i18n: {
    config: {
      defaultLocale: 'ar',
    },
  },
  upload: {
    config: {
      sizeLimit: env.int('UPLOAD_SIZE_LIMIT', 10 * 1024 * 1024),
      breakpoints: { xlarge: 1920, large: 1000, medium: 750, small: 500, xsmall: 64 },
      security: {
        allowedTypes: allowedMediaTypes,
        deniedTypes,
      },
    },
  },
});
