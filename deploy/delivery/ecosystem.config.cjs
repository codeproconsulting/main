const { PC_SERVICE, PC_SLOT } = process.env;
if (!['website', 'crm'].includes(PC_SERVICE) || !['blue', 'green'].includes(PC_SLOT))
  throw Error('Invalid delivery instance');
module.exports = {
  apps: [
    {
      name: 'proconsulting-' + PC_SERVICE + '-' + PC_SLOT,
      script: __dirname + '/worker.mjs',
      cwd: __dirname,
      interpreter: process.execPath,
      instances: 1,
      exec_mode: 'fork',
      kill_timeout: 14000,
      min_uptime: 8000,
      max_restarts: 3,
      restart_delay: 2000,
      env: { PC_SERVICE, PC_SLOT, NODE_ENV: 'production' },
    },
  ],
};
