/**
 * Central app metadata & release info (never stores personal data or secrets).
 */
export const APP_INFO = {
  name: 'Daily Path',
  version: '1.1.0',
  packageId: 'com.dailypath.app',
  buildChannel: 'desktop-web / android-ready',
} as const;

export interface PermissionDisclosure {
  permission: string;
  required: boolean;
  reason: string;
}

export const APP_PERMISSIONS: PermissionDisclosure[] = [
  {
    permission: 'Camera (android.permission.CAMERA)',
    required: false,
    reason:
      'Optional live mirror preview inside Private Wellness only. Never captures, saves, uploads, scores, or sends images to AI.',
  },
  {
    permission: 'Microphone (android.permission.RECORD_AUDIO)',
    required: false,
    reason:
      'Optional voice input inside Rose assistant only after explicit consent. Text-only mode works without it.',
  },
  {
    permission: 'Internet (android.permission.INTERNET)',
    required: false,
    reason:
      'Optional for external NHS/ACE tutorial links, Open-Meteo weather, and opt-in remote AI. Core quests, XP, journals, and animations work offline.',
  },
];

export const LOCAL_VS_SYNC_EXPLANATION = {
  localSummary:
    'By default, all Daily Path data stays strictly on this device inside browser localStorage (unencrypted), and is specific to this browser AND website address. Closing the browser, restarting your phone/computer, or publishing a normal update keeps your progress intact — switching browsers, devices, or website addresses starts a separate copy unless you import a JSON backup.',
  syncFutureSummary:
    'Optional cross-device cloud sync is NOT enabled in this version. If added later, each user must sign in to their own isolated account so one person’s data never mixes with another’s, with clear disclosure of what is stored online, encrypted transfer (HTTPS/TLS), and one-tap export/deletion controls.',
} as const;
