// Simple Vite build script
const { build } = require('vite');
build({
  configFile: 'vite.config.js',
  logLevel: 'info'
}).then(() => {
  console.log('Build completed successfully!');
  process.exit(0);
}).catch((err) => {
  console.error('Build failed:', err);
  process.exit(1);
});