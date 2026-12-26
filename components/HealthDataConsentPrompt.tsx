import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TouchableOpacity } from 'react-native';

import Box from '@/components/Box';
import Button from '@/components/Button';
import SheenSurface from '@/components/SheenSurface';
import Text from '@/components/Text';
import {
  HEALTH_DATA_CONSENT_PARAGRAPHS,
  PRIVACY_POLICY_URL,
} from '@/constants/legal';
import { useAppTheme } from '@/constants/theme';
import { useIntervalsAuth } from '@/hooks/useIntervalsAuth';
import type { HealthDataConsentPrompt as Prompt } from '@/lib/healthDataConsent';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';

export default function HealthDataConsentPrompt({
  prompt,
  onDecline = null,
}: {
  prompt: Prompt;
  onDecline?: (() => void) | null;
}) {
  return prompt === 'needsConsent' ? (
    <ConsentRequest onDecline={onDecline} />
  ) : (
    <AuthorizeAgain />
  );
}

function ConsentRequest({ onDecline }: { onDecline: (() => void) | null }) {
  const { t } = useTranslation(undefined, {
    keyPrefix: 'intervals.healthDataConsentPrompt',
  });
  const { colors } = useAppTheme();
  const { handleGrantHealthDataConsent, connecting } = useIntervalsAuth();
  const [ageConfirmed, setAgeConfirmed] = useState(false);

  return (
    <SheenSurface padding="base" gap="sm" alignItems="flex-start">
      <Text variant="body-l-semibold">{t('title')}</Text>
      {HEALTH_DATA_CONSENT_PARAGRAPHS.map(paragraph => (
        <Text key={paragraph} variant="body-s-regular" color="textSecondary">
          {t(paragraph)}
        </Text>
      ))}
      <TouchableOpacity
        onPress={() => WebBrowser.openBrowserAsync(PRIVACY_POLICY_URL)}
        activeOpacity={0.8}
        hitSlop={8}
        accessibilityRole="link"
      >
        <Text variant="body-s-medium" color="accent">
          {t('privacyPolicy')}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => setAgeConfirmed(confirmed => !confirmed)}
        activeOpacity={0.8}
        hitSlop={8}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: ageConfirmed }}
      >
        <Box flexDirection="row" alignItems="center" gap="sm">
          <Ionicons
            name={ageConfirmed ? 'checkbox' : 'square-outline'}
            size={20}
            color={ageConfirmed ? colors.accent : colors.textSecondary}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          />
          <Text variant="body-s-regular">{t('ageStatement')}</Text>
        </Box>
      </TouchableOpacity>
      <Box flexDirection="row" alignSelf="stretch" gap="sm">
        {onDecline && (
          <Box flex={1}>
            <Button
              variant="secondary"
              placement="content"
              disabled={connecting}
              onPress={onDecline}
            >
              <Text variant="body-l-semibold">{t('decline')}</Text>
            </Button>
          </Box>
        )}
        <Box flex={1}>
          <Button
            variant="primary"
            placement="content"
            disabled={!ageConfirmed || connecting}
            onPress={handleGrantHealthDataConsent}
          >
            <Text variant="body-l-semibold" color="textInverse">
              {t('agree')}
            </Text>
          </Button>
        </Box>
      </Box>
    </SheenSurface>
  );
}

function AuthorizeAgain() {
  const { t } = useTranslation(undefined, {
    keyPrefix: 'intervals.healthDataReauthorizationPrompt',
  });
  const { handleConnect, connecting } = useIntervalsAuth();

  return (
    <SheenSurface padding="base" gap="sm" alignItems="flex-start">
      <Text variant="body-s-regular" color="textSecondary">
        {t('message')}
      </Text>
      <TouchableOpacity
        onPress={handleConnect}
        disabled={connecting}
        activeOpacity={0.8}
        hitSlop={8}
        accessibilityRole="button"
      >
        <Text variant="body-s-medium" color="accent">
          {t('action')}
        </Text>
      </TouchableOpacity>
    </SheenSurface>
  );
}
