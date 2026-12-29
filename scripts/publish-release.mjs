import { pathToFileURL } from 'node:url';

const DEFAULT_ENDPOINT = 'https://calculator-tng-updates.amirmmj550.workers.dev/api/v1/admin/releases';

function parseArgs(argv) {
  const values = {};
  for (let index = 0; index < argv.length; index += 1) {
    const item = argv[index];
    if (!item.startsWith('--')) continue;
    const key = item.slice(2);
    const next = argv[index + 1];
    if (next && !next.startsWith('--')) {
      values[key] = next;
      index += 1;
    } else {
      values[key] = true;
    }
  }
  return values;
}

export async function publishRelease({
  token,
  version,
  channel = 'stable',
  notesEn,
  notesFa,
  minSupportedVersion,
  endpoint = DEFAULT_ENDPOINT,
  fetchImpl = fetch,
}) {
  if (!token || typeof token !== 'string') throw new Error('CLOUDFLARE_RELEASE_TOKEN is required.');
  if (!version || typeof version !== 'string') throw new Error('--version is required.');
  if (!['stable', 'beta'].includes(channel)) throw new Error('--channel must be stable or beta.');
  if (channel === 'stable' && version.includes('-')) throw new Error('Stable releases cannot use a prerelease version.');
  if (!notesEn || !notesFa) throw new Error('Both --notes-en and --notes-fa are required.');

  const payload = {
    version,
    channel,
    notes: { en: notesEn, fa: notesFa },
    ...(minSupportedVersion ? { minSupportedVersion } : {}),
  };

  const response = await fetchImpl(endpoint, {
    method: 'POST',
    redirect: 'error',
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(10_000),
  });

  const responseText = await response.text();
  let result;
  try { result = responseText ? JSON.parse(responseText) : {}; }
  catch { throw new Error(`Release service returned invalid JSON (HTTP ${response.status}).`); }

  if (!response.ok) {
    if (response.status === 409) throw new Error(`Version ${version} already exists. The archive is append-only; choose a new version.`);
    if (response.status === 401) throw new Error('Release publishing was not authorized. Check the GitHub/Cloudflare secret.');
    throw new Error(`Release publishing failed (HTTP ${response.status}): ${result.error || 'unknown_error'}`);
  }

  return result;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  try {
    const result = await publishRelease({
      token: process.env.CLOUDFLARE_RELEASE_TOKEN,
      version: args.version,
      channel: args.channel || 'stable',
      notesEn: args['notes-en'],
      notesFa: args['notes-fa'],
      minSupportedVersion: args['min-supported-version'],
    });
    process.stdout.write(`Published ${result.release.version} (${result.release.channel}).\n`);
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}