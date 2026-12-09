/**
 * The project's own modules that vite.config.ts uses, in one place. The
 * config loads this file with Vite's runnerImport, so these imports are
 * resolved the way the app's are (no file extensions needed), and they stay
 * out of the config bundle that Vite checks against Node's stricter rules.
 */
export { STATIC_ROUTES, OFFLINE_PAGES } from '../src/content/staticRoutes';
export { WEB_MANIFEST, SCREENSHOTS_GLOB } from '../src/content/manifest';
export { renderHome, homeLangOfPath, HOME_LANGS, APP_NAVIGATION } from '../src/content/home';
export { shareParamsOf, renderSharePage } from '../src/content/share';
export { handleDailyApi, memoryStore } from '../worker/daily';
export { handleTelemetry, memoryEvents } from '../worker/telemetry';
export { handleFeedback, FEEDBACK_PATH } from '../worker/feedback';
export { default as dailies } from '../src/content/dailies.json';
export { default as advent } from '../src/content/advent.json';
