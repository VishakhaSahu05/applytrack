import baseConfig from './playwright.config.js';

/** `npm run screenshots` regenerates the README images in docs/screenshots. */
export default { ...baseConfig, testMatch: '**/*.screens.js' };
