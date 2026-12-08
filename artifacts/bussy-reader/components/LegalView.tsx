import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { legalDocuments, LegalTab } from '@/constants/legalContent';
import { useLibrary } from '@/context/LibraryContext';
import { useColors } from '@/hooks/useColors';

type LegalViewProps = {
  initialTab?: LegalTab;
};

const tabLabels: Record<LegalTab, string> = {
  terms: 'Terms of Use (EULA)',
  privacy: 'Privacy Policy',
};

export default function LegalView({ initialTab = 'terms' }: LegalViewProps) {
  const insets = useSafeAreaInsets();
  const { settings } = useLibrary();
  const colors = useColors(settings.theme);
  const [activeTab, setActiveTab] = useState<LegalTab>(initialTab);
  const document = legalDocuments[activeTab];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Go back"
          accessibilityRole="button"
          onPress={() => router.back()}
          style={[styles.backButton, { backgroundColor: colors.card }]}
        >
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.screenTitle, { color: colors.foreground }]}>Terms & Privacy</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View
        accessibilityRole="tablist"
        style={[styles.tabs, { backgroundColor: colors.card, borderColor: colors.border }]}
      >
        {(Object.keys(tabLabels) as LegalTab[]).map((tab) => {
          const selected = activeTab === tab;
          return (
            <Pressable
              key={tab}
              accessibilityRole="tab"
              accessibilityLabel={tabLabels[tab]}
              accessibilityState={{ selected }}
              onPress={() => setActiveTab(tab)}
              style={[
                styles.tab,
                selected && { backgroundColor: colors.primary },
              ]}
            >
              <Text
                numberOfLines={2}
                style={[
                  styles.tabLabel,
                  { color: selected ? colors.primaryForeground : colors.mutedForeground },
                ]}
              >
                {tabLabels[tab]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.document,
          { paddingBottom: Math.max(insets.bottom, 20) + 24 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text accessibilityRole="header" style={[styles.documentTitle, { color: colors.foreground }]}>
          {document.title}
        </Text>
        <Text style={[styles.lastUpdated, { color: colors.mutedForeground }]}>
          {document.lastUpdated}
        </Text>

        {document.sections.map((section) => (
          <View key={section.heading} style={styles.section}>
            <Text accessibilityRole="header" style={[styles.sectionHeading, { color: colors.foreground }]}>
              {section.heading}
            </Text>
            {section.paragraphs.map((paragraph, index) => (
              <Text
                key={`${section.heading}-${index}`}
                selectable
                style={[styles.paragraph, { color: colors.mutedForeground }]}
              >
                {paragraph}
              </Text>
            ))}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 16,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSpacer: { width: 42 },
  screenTitle: { fontSize: 19, fontWeight: '700' },
  tabs: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 14,
    padding: 4,
    marginHorizontal: 20,
    marginBottom: 20,
  },
  tab: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    flex: 1,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 7,
  },
  tabLabel: { textAlign: 'center', fontSize: 12, lineHeight: 16, fontWeight: '600' },
  document: { paddingHorizontal: 22, maxWidth: 760, width: '100%', alignSelf: 'center' },
  documentTitle: { fontSize: 23, lineHeight: 31, fontWeight: '700' },
  lastUpdated: { fontSize: 12, lineHeight: 18, marginTop: 7, marginBottom: 24 },
  section: { marginBottom: 23 },
  sectionHeading: { fontSize: 15, lineHeight: 22, fontWeight: '700', marginBottom: 8 },
  paragraph: { fontSize: 14, lineHeight: 23, marginBottom: 10 },
});
