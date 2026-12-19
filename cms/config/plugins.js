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

/**
 * Media storage. UPLOAD_PROVIDER=local (default) keeps files in public/uploads, which is fine on one
 * VM with a persistent disk. In the cloud, containers are replaceable, so use UPLOAD_PROVIDER=s3:
 * any S3-compatible bucket works (AWS S3, Cloudflare R2, Google Cloud Storage interop, DigitalOcean
 * Spaces, MinIO). See docs/DEPLOY-CLOUD.md.
 */
const s3Upload = (env) => ({
  provider: 'aws-s3',
  providerOptions: {
    // Public URL files are served from (bucket website or CDN), e.g. https://media.aljute.sa
    baseUrl: env('S3_PUBLIC_URL', undefined),
    rootPath: env('S3_ROOT_PATH', ''),
    s3Options: {
      credentials: {
        accessKeyId: env('S3_ACCESS_KEY_ID'),
        secretAccessKey: env('S3_SECRET_ACCESS_KEY'),
      },
      region: env('S3_REGION', 'auto'),
      // Leave empty for AWS S3. Set for R2 / GCS / MinIO, e.g. https://<account>.r2.cloudflarestorage.com
      endpoint: env('S3_ENDPOINT', undefined),
      forcePathStyle: env.bool('S3_FORCE_PATH_STYLE', false),
      params: {
        Bucket: env('S3_BUCKET'),
        // Empty = send no ACL header (R2, and AWS buckets with "bucket owner enforced"); make the
        // bucket publicly readable instead. Set "public-read" only for buckets that still use ACLs.
        ACL: env('S3_ACL', '') || undefined,
      },
    },
  },
  actionOptions: { upload: {}, uploadStream: {}, delete: {} },
});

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
      ...(env('UPLOAD_PROVIDER', 'local') === 's3' ? s3Upload(env) : {}),
      sizeLimit: env.int('UPLOAD_SIZE_LIMIT', 10 * 1024 * 1024),
      breakpoints: { xlarge: 1920, large: 1000, medium: 750, small: 500, xsmall: 64 },
      security: {
        allowedTypes: allowedMediaTypes,
        deniedTypes,
      },
    },
  },
});
