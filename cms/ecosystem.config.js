// PM2 process file for Hostinger VPS:  pm2 start ecosystem.config.js --env production
module.exports = {
  apps: [
    {
      name: 'aljute-cms',
      cwd: __dirname,
      script: 'npm',
      args: 'run start',
      instances: 1,
      autorestart: true,
      max_memory_restart: '1G',
      env_production: { NODE_ENV: 'production' },
    },
  ],
};
