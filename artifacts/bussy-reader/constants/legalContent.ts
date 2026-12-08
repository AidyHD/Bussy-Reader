export type LegalTab = 'terms' | 'privacy';

export type LegalSection = {
  heading: string;
  paragraphs: string[];
};

export type LegalDocument = {
  title: string;
  lastUpdated: string;
  sections: LegalSection[];
};

export const legalDocuments: Record<LegalTab, LegalDocument> = {
  terms: {
    title: 'Terms of Use & End User License Agreement (EULA)',
    lastUpdated: 'Last Updated: December 2026',
    sections: [
      {
        heading: '1. Acceptance of Terms',
        paragraphs: [
          'By downloading, installing, or using Cheeky Reader ("the App"), developed by Koki.Ai ("we," "us," or "our"), you agree to be bound by these Terms of Use. If you do not agree, do not use the App.',
        ],
      },
      {
        heading: '2. Nature of the Service & User Content Responsibility',
        paragraphs: [
          'Cheeky Reader is a strictly local document-viewing and text-to-speech utility designed to read user-supplied files (such as PDF, EPUB, and TXT documents). We do not host, provide, index, or distribute books or third-party media. You retain full ownership and responsibility for any files you import into the App, and you represent and warrant that you own the copyright or hold explicit legal permission to access and process every file you load into the App.',
        ],
      },
      {
        heading: '3. Prohibited Use',
        paragraphs: [
          'You agree not to use the App to:',
          'Infringe upon the intellectual property or copyright rights of any author, publisher, or third party.',
          'Distribute, share, broadcast, or commercially exploit copyrighted works or audio generated from protected works.',
          'Circumvent, disable, or tamper with Digital Rights Management (DRM) or technical protection measures on any digital file.',
        ],
      },
      {
        heading: '4. Disclaimer of Warranties ("As-Is")',
        paragraphs: [
          'THE APP IS PROVIDED ON AN "AS IS" AND "AS AVAILABLE" BASIS WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, OR NON-INFRINGEMENT. WE DO NOT GUARANTEE THAT THE APP WILL BE ERROR-FREE, UNINTERRUPTED, OR COMPATIBLE WITH EVERY DOCUMENT FORMAT.',
        ],
      },
      {
        heading: '5. Limitation of Liability',
        paragraphs: [
          'TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, IN NO EVENT SHALL KOKI.AI BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY LOSS OF DATA, CORRUPTED FILES, OR LOST PROFITS ARISING OUT OF YOUR USE OF OR INABILITY TO USE THE APP. OUR TOTAL CUMULATIVE LIABILITY FOR ANY CLAIM ARISING UNDER THESE TERMS SHALL NOT EXCEED THE AMOUNT YOU PAID TO DOWNLOAD THE APP (OR R100 / $5 USD IF THE APP WAS FREE).',
        ],
      },
      {
        heading: '6. Contact',
        paragraphs: ['For legal or support inquiries, contact us at aidanleonb@gmail.com.'],
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    lastUpdated: 'Last Updated: December 2026',
    sections: [
      {
        heading: '1. Overview',
        paragraphs: [
          'Koki.Ai built Cheeky Reader with a local-first architecture. Your privacy is fundamental to how the App works.',
        ],
      },
      {
        heading: '2. Local Document Processing (Zero Server Uploads)',
        paragraphs: [
          'All documents (PDF, EPUB, TXT), bookmarks, and reading positions imported into Cheeky Reader are processed and stored strictly locally on your device. Your files are never uploaded to, stored on, or transmitted through our servers.',
        ],
      },
      {
        heading: '3. Text-to-Speech (TTS) Processing',
        paragraphs: [
          'When using built-in device speech engines, all text-to-speech conversion happens offline on your device.',
        ],
      },
      {
        heading: '4. Data Collection & Analytics',
        paragraphs: [
          'We do not collect, sell, or share your personal data, reading history, or document contents.',
        ],
      },
      {
        heading: '5. Your Rights & Data Deletion',
        paragraphs: [
          'Because all data resides locally on your device, you have complete control over it. Deleting a file inside the App or uninstalling the App permanently removes all associated local data from your device.',
        ],
      },
      {
        heading: '6. Contact Us',
        paragraphs: [
          'If you have questions about this Privacy Policy, contact us at aidanleonb@gmail.com.',
        ],
      },
    ],
  },
};
