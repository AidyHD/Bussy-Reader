import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as WebBrowser from 'expo-web-browser';
import { UpdateNotificationProvider } from '../UpdateNotificationContext';

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '1.0.0' } },
}));

jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async () => null),
    setItem: jest.fn(async () => undefined),
  },
}));

jest.mock('@/context/LibraryContext', () => ({
  useLibrary: () => ({ settings: { theme: 'pitch' } }),
}));

jest.mock('@/hooks/useColors', () => ({
  useColors: () => ({
    background: '#0C0D0C',
    foreground: '#F1EEE8',
    card: '#171917',
    primary: '#FF7D68',
    primaryForeground: '#1B0D0A',
    mutedForeground: '#979891',
    accent: '#2B2521',
    border: '#2A2D29',
  }),
}));

jest.mock('@expo/vector-icons', () => ({
  Feather: ({ name }: { name: string }) => {
    const React = require('react');
    const { Text } = require('react-native');
    return React.createElement(Text, null, name);
  },
}));

describe('UpdateNotificationProvider', () => {
  const originalFetch = global.fetch;
  const openBrowserAsync = WebBrowser.openBrowserAsync as jest.MockedFunction<typeof WebBrowser.openBrowserAsync>;

  beforeEach(() => {
    jest.clearAllMocks();
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        tag_name: 'v1.1.0',
        name: 'Cheeky Reader 1.1.0',
        html_url: 'https://github.com/AidyHD/Bussy-Reader/releases/tag/v1.1.0',
        assets: [{
          name: 'cheeky-reader.apk',
          browser_download_url: 'https://github.com/AidyHD/Bussy-Reader/releases/download/v1.1.0/cheeky-reader.apk',
        }],
        draft: false,
        prerelease: false,
      }),
    }) as unknown as typeof fetch;
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it('shows the latest release popup and opens its APK asset', async () => {
    const { getByText, getByRole } = render(
      <UpdateNotificationProvider>
        <></>
      </UpdateNotificationProvider>,
    );

    await waitFor(() => expect(getByText('Update available')).toBeTruthy());
    expect(getByText(/Cheeky Reader 1\.1\.0 is available/)).toBeTruthy();

    fireEvent.press(getByRole('button', { name: 'Download update' }));

    await waitFor(() => {
      expect(openBrowserAsync).toHaveBeenCalledWith(
        'https://github.com/AidyHD/Bussy-Reader/releases/download/v1.1.0/cheeky-reader.apk',
      );
    });
  });

  it('remembers when a release popup is dismissed', async () => {
    const { getByText, queryByText } = render(
      <UpdateNotificationProvider>
        <></>
      </UpdateNotificationProvider>,
    );

    await waitFor(() => expect(getByText('Update available')).toBeTruthy());
    fireEvent.press(getByText('Not now'));

    await waitFor(() => expect(queryByText('Update available')).toBeNull());
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      'cheeky-reader-update-dismissed-tag-v1',
      'v1.1.0',
    );
  });
});
