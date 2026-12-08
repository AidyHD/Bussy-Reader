import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import LegalView from '../LegalView';
import { legalDocuments } from '@/constants/legalContent';

jest.mock('expo-router', () => ({
  router: { back: jest.fn() },
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock('@/hooks/useColors', () => ({
  useColors: () => ({
    background: '#0C0D0C',
    foreground: '#F1EEE8',
    card: '#171917',
    primary: '#FF7D68',
    primaryForeground: '#1B0D0A',
    mutedForeground: '#979891',
    border: '#2A2D29',
  }),
}));

jest.mock('@/context/LibraryContext', () => ({
  useLibrary: () => ({
    settings: { theme: 'pitch' },
  }),
}));

jest.mock('@expo/vector-icons', () => ({
  Feather: ({ name }: { name: string }) => {
    const React = require('react');
    const { Text } = require('react-native');
    return React.createElement(Text, null, name);
  },
}));

describe('LegalView', () => {
  it('shows the EULA by default and switches to the Privacy Policy tab', () => {
    const { getByText, getByRole } = render(<LegalView />);

    expect(getByText(legalDocuments.terms.title)).toBeTruthy();
    expect(getByText(legalDocuments.terms.sections[0].paragraphs[0])).toBeTruthy();

    fireEvent.press(getByRole('tab', { name: 'Privacy Policy' }));

    expect(getByRole('header', { name: legalDocuments.privacy.title })).toBeTruthy();
    expect(getByText(legalDocuments.privacy.sections[0].paragraphs[0])).toBeTruthy();
  });

  it('opens directly on the Privacy Policy for the /privacy route', () => {
    const { getByRole } = render(<LegalView initialTab="privacy" />);
    expect(getByRole('header', { name: legalDocuments.privacy.title })).toBeTruthy();
  });

  it('includes the exact supplied EULA liability and contact wording', () => {
    const { getByText } = render(<LegalView initialTab="terms" />);
    expect(getByText(legalDocuments.terms.sections[4].paragraphs[0])).toBeTruthy();
    expect(getByText('For legal or support inquiries, contact us at aidanleonb@gmail.com.')).toBeTruthy();
  });
});
