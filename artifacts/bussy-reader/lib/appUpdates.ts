export type AvailableAppRelease = {
  tag: string;
  version: string;
  title: string;
  downloadUrl: string;
};

type GitHubRelease = {
  tag_name?: unknown;
  name?: unknown;
  html_url?: unknown;
  assets?: unknown;
  draft?: unknown;
  prerelease?: unknown;
};

const LATEST_RELEASE_URL = 'https://api.github.com/repos/AidyHD/Bussy-Reader/releases/latest';

function parseVersion(value: string): [number, number, number] | null {
  const match = value.match(/(?:^|[^0-9])v?(\d+)\.(\d+)\.(\d+)(?:$|[^0-9])/i);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

export function isVersionNewer(candidate: string, current: string): boolean {
  const candidateParts = parseVersion(candidate);
  const currentParts = parseVersion(current);
  if (!candidateParts || !currentParts) return false;

  for (let index = 0; index < candidateParts.length; index += 1) {
    if (candidateParts[index] > currentParts[index]) return true;
    if (candidateParts[index] < currentParts[index]) return false;
  }
  return false;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export async function fetchAvailableRelease(
  currentVersion: string,
  fetcher: typeof fetch = fetch,
): Promise<AvailableAppRelease | null> {
  const response = await fetcher(LATEST_RELEASE_URL, {
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });

  // A 404 means no published, stable GitHub Release exists yet.
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`GitHub release check failed with status ${response.status}`);
  }

  const payload: unknown = await response.json();
  if (!isRecord(payload)) return null;

  const tag = typeof payload.tag_name === 'string' ? payload.tag_name : '';
  if (!tag || payload.draft === true || payload.prerelease === true || !isVersionNewer(tag, currentVersion)) {
    return null;
  }

  const releasePage = typeof payload.html_url === 'string' ? payload.html_url : '';
  const assets = Array.isArray(payload.assets) ? payload.assets : [];
  const apkAsset = assets.find((asset) =>
    isRecord(asset)
    && typeof asset.name === 'string'
    && asset.name.toLowerCase().endsWith('.apk')
    && typeof asset.browser_download_url === 'string'
    && asset.browser_download_url.startsWith('https://'),
  );
  const assetUrl = isRecord(apkAsset) && typeof apkAsset.browser_download_url === 'string'
    ? apkAsset.browser_download_url
    : '';
  const downloadUrl = assetUrl || releasePage;
  if (!downloadUrl.startsWith('https://')) return null;

  return {
    tag,
    version: tag.replace(/^v/i, ''),
    title: typeof payload.name === 'string' && payload.name.trim() ? payload.name : `Version ${tag}`,
    downloadUrl,
  };
}
