import type { ReactElement, ReactNode } from 'react';
import { ActivityIndicator } from 'react-native';

import Box from '@/components/Box';
import TappableRow from '@/components/TappableRow';
import Text from '@/components/Text';
import { useAppTheme } from '@/constants/theme';
import type { AppTheme } from '@/constants/theme';
import { useLargeText } from '@/hooks/useLargeText';
import { Ionicons } from '@expo/vector-icons';

export const ICON_TILE_SIZE = 28;

type IconName = React.ComponentProps<typeof Ionicons>['name'];
type IconColor = Extract<
  keyof AppTheme['colors'],
  'accent' | 'success' | 'danger' | 'neutral'
>;
type BuiltInTrailing = 'chevron' | 'external' | 'none';

type SettingsRowIcon =
  | { icon: IconName; iconColor: IconColor; appIcon?: never }
  | { appIcon: ReactElement; icon?: never; iconColor?: never };

type SettingsRowProps = SettingsRowIcon & {
  label: string;
  subtitle?: string;
  value?: string;
  trailing?: BuiltInTrailing | React.ReactNode;
  textAction?: ReactNode;
  onPress?: () => void;
  danger?: boolean;
  loading?: boolean;
};

export default function SettingsRow({
  icon,
  iconColor,
  appIcon,
  label,
  subtitle,
  value,
  trailing = 'none',
  textAction,
  onPress,
  danger,
  loading,
}: SettingsRowProps) {
  const theme = useAppTheme();
  const largeText = useLargeText();
  const valueUnderLabel = Boolean(value) && largeText;
  const valueBeside = Boolean(value) && !largeText;
  const valueMayTruncate = !subtitle;

  function renderTrailing() {
    if (loading) {
      return (
        <ActivityIndicator
          testID="settings-row-loading"
          color={theme.colors.textPrimary}
        />
      );
    }

    if (trailing === 'chevron' && !danger) {
      return (
        <Ionicons
          testID="settings-row-chevron"
          name="chevron-forward"
          size={18}
          color={theme.colors.textTertiary}
        />
      );
    }

    if (trailing === 'external') {
      return (
        <Ionicons
          testID="settings-row-external"
          name="open-outline"
          size={18}
          color={theme.colors.textTertiary}
        />
      );
    }

    if (trailing === 'chevron' || trailing === 'none') return null;

    return trailing;
  }

  function renderContent() {
    const trailingContent = renderTrailing();

    return (
      <Box
        flexDirection="row"
        alignItems="center"
        paddingVertical="md"
        paddingHorizontal="base"
        style={{ minHeight: 44 }}
      >
        <Box marginRight="md">
          {appIcon ?? (
            <Box
              width={ICON_TILE_SIZE}
              height={ICON_TILE_SIZE}
              borderRadius="md"
              alignItems="center"
              justifyContent="center"
              backgroundColor={iconColor}
            >
              <Ionicons name={icon} size={16} color={theme.colors.white} />
            </Box>
          )}
        </Box>

        <Box
          flex={valueBeside && valueMayTruncate ? undefined : 1}
          flexShrink={valueBeside && valueMayTruncate ? 0 : undefined}
        >
          <Text
            variant="body-l-regular"
            color={danger ? 'danger' : 'textPrimary'}
          >
            {label}
          </Text>
          {subtitle ? (
            <Text variant="body-s-regular" color="textSecondary">
              {subtitle}
            </Text>
          ) : null}
          {valueUnderLabel ? (
            <Text variant="body-s-regular" color="textSecondary">
              {value}
            </Text>
          ) : null}
          {textAction && largeText ? (
            <Box alignSelf="flex-start" marginTop="sm">
              {textAction}
            </Box>
          ) : null}
        </Box>

        {valueBeside ? (
          <Text
            variant="body-s-regular"
            color="textSecondary"
            numberOfLines={1}
            ellipsizeMode="middle"
            marginLeft="md"
            textAlign="right"
            flex={valueMayTruncate ? 1 : undefined}
          >
            {value}
          </Text>
        ) : null}

        {trailingContent ? <Box marginLeft="sm">{trailingContent}</Box> : null}
        {textAction && !largeText ? (
          <Box marginLeft="sm">{textAction}</Box>
        ) : null}
      </Box>
    );
  }

  if (!onPress) return renderContent();

  return <TappableRow onPress={onPress}>{renderContent()}</TappableRow>;
}
