import { fetchAvailableRelease, isVersionNewer } from '../appUpdates';

function createFetchResponse(body: unknown, status = 200): typeof fetch {
  const fetchMock = jest.fn(async () => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  }) as unknown as Response);
  return fetchMock as unknown as typeof fetch;
}

describe('app update release lookup', () => {
  it('compares semantic app versions and accepts an optional v prefix', () => {
    expect(isVersionNewer('v1.2.0', '1.1.9')).toBe(true);
    expect(isVersionNewer('1.0.0', 'v1.0.0')).toBe(false);
    expect(isVersionNewer('1.1.0', '1.10.0')).toBe(false);
    expect(isVersionNewer('beta', '1.0.0')).toBe(false);
  });

  it('returns the APK asset for a newer published release', async () => {
    const fetcher = createFetchResponse({
      tag_name: 'v1.2.0',
      name: 'Cheeky Reader 1.2.0',
      html_url: 'https://github.com/AidyHD/Bussy-Reader/releases/tag/v1.2.0',
      assets: [
        {
          name: 'Cheeky-Reader.apk',
          browser_download_url: 'https://github.com/AidyHD/Bussy-Reader/releases/download/v1.2.0/Cheeky-Reader.apk',
        },
      ],
      draft: false,
      prerelease: false,
    });

    await expect(fetchAvailableRelease('1.0.0', fetcher)).resolves.toEqual({
      tag: 'v1.2.0',
      version: '1.2.0',
      title: 'Cheeky Reader 1.2.0',
      downloadUrl: 'https://github.com/AidyHD/Bussy-Reader/releases/download/v1.2.0/Cheeky-Reader.apk',
    });
  });

  it('falls back to the release page if no APK asset is attached', async () => {
    const fetcher = createFetchResponse({
      tag_name: '1.1.0',
      html_url: 'https://github.com/AidyHD/Bussy-Reader/releases/tag/1.1.0',
      assets: [],
      draft: false,
      prerelease: false,
    });

    await expect(fetchAvailableRelease('1.0.0', fetcher)).resolves.toMatchObject({
      tag: '1.1.0',
      downloadUrl: 'https://github.com/AidyHD/Bussy-Reader/releases/tag/1.1.0',
    });
  });

  it('does not offer the installed version or pre-releases', async () => {
    const fetcher = createFetchResponse({
      tag_name: 'v1.0.0',
      html_url: 'https://github.com/AidyHD/Bussy-Reader/releases/tag/v1.0.0',
      assets: [],
      draft: false,
      prerelease: false,
    });
    await expect(fetchAvailableRelease('1.0.0', fetcher)).resolves.toBeNull();
  });

  it('treats a missing public release as no update', async () => {
    await expect(fetchAvailableRelease('1.0.0', createFetchResponse({}, 404))).resolves.toBeNull();
  });
});
