import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';
import React, {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Alert,
  AppState,
  Linking,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AvailableAppRelease, fetchAvailableRelease } from '@/lib/appUpdates';
import { useLibrary } from '@/context/LibraryContext';
import { useColors } from '@/hooks/useColors';

const LAST_CHECKED_AT_KEY = 'cheeky-reader-update-last-checked-v1';
const DISMISSED_TAG_KEY = 'cheeky-reader-update-dismissed-tag-v1';
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 8000;

type CheckOptions = { manual?: boolean };
type UpdateNotificationContextValue = {
  checkForUpdates: (options?: CheckOptions) => Promise<void>;
  isChecking: boolean;
};

const UpdateNotificationContext = createContext<UpdateNotificationContextValue | null>(null);

export function useUpdateNotifications() {
  const context = useContext(UpdateNotificationContext);
  if (!context) {
    throw new Error('useUpdateNotifications must be used within UpdateNotificationProvider');
  }
  return context;
}

export function UpdateNotificationProvider({ children }: PropsWithChildren) {
  const { settings } = useLibrary();
  const colors = useColors(settings.theme);
  const currentVersion = Constants.expoConfig?.version ?? '0.0.0';
  const [release, setRelease] = useState<AvailableAppRelease | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const inFlightRef = useRef(false);
  const dismissedTagRef = useRef<string | null>(null);

  const checkForUpdates = useCallback(async ({ manual = false }: CheckOptions = {}) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setIsChecking(true);
    let timeout: ReturnType<typeof setTimeout> | undefined;

    try {
      const [lastCheckedAt, dismissedTag] = await Promise.all([
        AsyncStorage.getItem(LAST_CHECKED_AT_KEY),
        AsyncStorage.getItem(DISMISSED_TAG_KEY),
      ]);
      dismissedTagRef.current = dismissedTag;
      const lastChecked = Number(lastCheckedAt) || 0;
      if (!manual && Date.now() - lastChecked < CHECK_INTERVAL_MS) return;

      const controller = new AbortController();
      timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
      const available = await fetchAvailableRelease(currentVersion, (url, init) =>
        fetch(url, { ...init, signal: controller.signal }),
      );
      await AsyncStorage.setItem(LAST_CHECKED_AT_KEY, String(Date.now()));

      if (available) {
        if (manual || dismissedTagRef.current !== available.tag) {
          setRelease(available);
        }
      } else if (manual) {
        Alert.alert('You’re up to date', `Cheeky Reader ${currentVersion} is the latest version.`);
      }
    } catch {
      if (manual) {
        Alert.alert(
          'Could not check for updates',
          'Connect to the internet and try again.',
        );
      }
    } finally {
      if (timeout) clearTimeout(timeout);
      inFlightRef.current = false;
      setIsChecking(false);
    }
  }, [currentVersion]);

  useEffect(() => {
    void checkForUpdates();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void checkForUpdates();
    });
    return () => subscription.remove();
  }, [checkForUpdates]);

  const dismissRelease = async () => {
    if (release) {
      dismissedTagRef.current = release.tag;
      try {
        await AsyncStorage.setItem(DISMISSED_TAG_KEY, release.tag);
      } catch {
        // Keep the current session usable if the device cannot persist this choice.
      }
    }
    setRelease(null);
  };

  const openRelease = async () => {
    if (!release) return;
    const url = release.downloadUrl;
    await dismissRelease();
    try {
      await WebBrowser.openBrowserAsync(url);
    } catch {
      try {
        await Linking.openURL(url);
      } catch {
        Alert.alert('Could not open the release', 'Try opening the update link again later.');
      }
    }
  };

  const value = useMemo(
    () => ({ checkForUpdates, isChecking }),
    [checkForUpdates, isChecking],
  );

  return (
    <UpdateNotificationContext.Provider value={value}>
      {children}
      <Modal
        visible={release !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => { void dismissRelease(); }}
      >
        <View style={styles.backdrop}>
          <View
            accessibilityViewIsModal
            accessibilityRole="alert"
            style={[styles.dialog, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <View style={[styles.icon, { backgroundColor: colors.accent }]}>
              <Feather name="download-cloud" size={24} color={colors.primary} />
            </View>
            <Text accessibilityRole="header" style={[styles.title, { color: colors.foreground }]}>
              Update available
            </Text>
            <Text style={[styles.message, { color: colors.mutedForeground }]}>
              Cheeky Reader {release?.version} is available. Download the latest version for new features and fixes.
            </Text>
            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => { void dismissRelease(); }}
                style={[styles.secondaryButton, { borderColor: colors.border }]}
              >
                <Text style={[styles.secondaryLabel, { color: colors.foreground }]}>Not now</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => { void openRelease(); }}
                style={[styles.primaryButton, { backgroundColor: colors.primary }]}
              >
                <Text style={[styles.primaryLabel, { color: colors.primaryForeground }]}>Download update</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </UpdateNotificationContext.Provider>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: 'rgba(0,0,0,0.68)',
  },
  dialog: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 24,
    padding: 24,
  },
  icon: { width: 54, height: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  title: { fontSize: 21, lineHeight: 28, fontWeight: '700', textAlign: 'center' },
  message: { fontSize: 14, lineHeight: 22, textAlign: 'center', marginTop: 10 },
  actions: { width: '100%', flexDirection: 'row', gap: 10, marginTop: 24 },
  secondaryButton: { minHeight: 48, flex: 1, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderRadius: 14, paddingHorizontal: 10 },
  primaryButton: { minHeight: 48, flex: 1.4, justifyContent: 'center', alignItems: 'center', borderRadius: 14, paddingHorizontal: 10 },
  secondaryLabel: { fontSize: 13, fontWeight: '600' },
  primaryLabel: { fontSize: 13, fontWeight: '700' },
});
