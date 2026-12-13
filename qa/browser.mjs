import {chromium} from 'playwright';
import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export const local = pathToFileURL(resolve('dist/index.html')).href;
export async function launch(options={}) {
  const executablePath = [
    process.env.CHROMIUM_PATH,
    chromium.executablePath(),
    process.env.PROGRAMFILES + '/Google/Chrome/Application/chrome.exe',
  ].find(p => p && existsSync(p));
  return chromium.launch({executablePath, ...options});
}
