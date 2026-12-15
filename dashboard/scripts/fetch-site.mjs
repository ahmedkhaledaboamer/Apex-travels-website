// The dashboard shares the website's schema, data and public folder (@site).
// In the monorepo they sit next to it in ../website. When the dashboard is built
// on its own (e.g. the standalone repo on Vercel), clone the website into ./.site.
import { execSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';

const SITE_REPO = process.env.SITE_REPO || 'https://github.com/ahmedkhaledaboamer/Apex-travels-website.git';
const SITE_BRANCH = process.env.SITE_BRANCH || 'main';

if (existsSync('../website/src')) {
  console.log('[fetch-site] using ../website');
  process.exit(0);
}

rmSync('.site', { recursive: true, force: true });
rmSync('.site-repo', { recursive: true, force: true });
console.log(`[fetch-site] cloning ${SITE_REPO} (${SITE_BRANCH})`);
execSync(`git clone --depth 1 --branch ${SITE_BRANCH} ${SITE_REPO} .site-repo`, { stdio: 'inherit' });

// The website repo keeps the site under website/; keep just that part.
const from = existsSync('.site-repo/website/src') ? '.site-repo/website' : '.site-repo';
execSync(process.platform === 'win32' ? `move "${from}" .site` : `mv "${from}" .site`, { stdio: 'inherit', shell: true });
rmSync('.site-repo', { recursive: true, force: true });
console.log('[fetch-site] ready in ./.site');
