import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';

import Box from '@/components/Box';
import CappedText from '@/components/CappedText';
import GlassControl from '@/components/GlassControl';
import { LARGEST_FONT_SCALE_FITTING_HEADER_TITLE } from '@/components/ScreenHeader';
import { LARGEST_FONT_SCALE_FITTING_SEGMENTS } from '@/components/SegmentedControl';
import Tappable from '@/components/Tappable';
import CalendarViewToggle from '@/components/calendar/CalendarViewToggle';
import type { CalendarTitle } from '@/components/calendar/useCalendarLabels';
import { useAppTheme } from '@/constants/theme';
import type { CalendarRefreshStatus } from '@/lib/calendarRefreshStatus';
import type { CalendarView } from '@/lib/calendarView';
import { liquidGlassAvailable } from '@/lib/liquidGlass';
import { Ionicons } from '@expo/vector-icons';
import { GlassContainer } from 'expo-glass-effect';

const REFRESH_SLOT_SIZE = 24;
const REFRESH_ICON_SIZE = 22;
const NAV_BUTTON_SIZE = 36;
const NAV_ICON_SIZE = 20;

const NativeGlassGroupOrPlainView = liquidGlassAvailable
  ? GlassContainer
  : View;

export interface CalendarHeaderProps {
  view: CalendarView;
  previousView?: CalendarView;
  onViewChange: (view: CalendarView) => void;
  title: CalendarTitle;
  onPrevious: () => void;
  onNext: () => void;
  showTodayPill: boolean;
  onToday: () => void;
  onRefresh: () => void;
  refreshStatus: CalendarRefreshStatus;
}

export default function CalendarHeader({
  view,
  previousView,
  onViewChange,
  title,
  onPrevious,
  onNext,
  showTodayPill,
  onToday,
  onRefresh,
  refreshStatus,
}: CalendarHeaderProps) {
  const { t } = useTranslation(undefined, { keyPrefix: 'calendar' });
  const theme = useAppTheme();

  return (
    <NativeGlassGroupOrPlainView>
      <Box
        flexDirection="row"
        alignItems="center"
        justifyContent="space-between"
        flexWrap="wrap"
        rowGap="sm"
        paddingHorizontal="md"
      >
        <CalendarViewToggle
          view={view}
          previousView={previousView}
          onViewChange={onViewChange}
        />

        <Box
          flexDirection="row"
          alignItems="center"
          gap="md"
          style={{ marginLeft: 'auto' }}
        >
          {showTodayPill && (
            <GlassControl
              placement="chrome"
              onPress={onToday}
              hitSlop={{ top: 8, bottom: 8 }}
              accessibilityLabel={t('today')}
              surfaceStyle={{
                paddingHorizontal: theme.spacing.base,
                paddingVertical: theme.spacing.sm,
              }}
            >
              <CappedText
                variant="body-s-medium"
                largestFontScale={LARGEST_FONT_SCALE_FITTING_SEGMENTS}
              >
                {t('today')}
              </CappedText>
            </GlassControl>
          )}

          <Box
            width={REFRESH_SLOT_SIZE}
            height={REFRESH_SLOT_SIZE}
            alignItems="center"
            justifyContent="center"
          >
            {refreshStatus === 'refreshing' ? (
              <ActivityIndicator
                size="small"
                color={theme.colors.textSecondary}
                testID="calendar-refreshing"
              />
            ) : (
              <Tappable
                onPress={onRefresh}
                disabled={refreshStatus === 'disabled'}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={t('refresh')}
              >
                <Ionicons
                  name="refresh"
                  size={REFRESH_ICON_SIZE}
                  color={theme.colors.textSecondary}
                />
              </Tappable>
            )}
          </Box>
        </Box>
      </Box>

      <Box
        flexDirection="row"
        alignItems="center"
        justifyContent="space-between"
        paddingHorizontal="md"
        marginVertical="base"
      >
        <NavButton
          icon="chevron-back"
          label={t('previous')}
          onPress={onPrevious}
        />
        <CappedText
          variant="h3"
          flex={1}
          textAlign="center"
          marginHorizontal="sm"
          largestFontScale={LARGEST_FONT_SCALE_FITTING_HEADER_TITLE}
          accessibilityRole="header"
          accessibilityLabel={title.spoken}
        >
          {title.shown}
        </CappedText>
        <NavButton icon="chevron-forward" label={t('next')} onPress={onNext} />
      </Box>
    </NativeGlassGroupOrPlainView>
  );
}

interface NavButtonProps {
  icon: 'chevron-back' | 'chevron-forward';
  label: string;
  onPress: () => void;
}

function NavButton({ icon, label, onPress }: NavButtonProps) {
  const theme = useAppTheme();

  return (
    <GlassControl
      placement="chrome"
      onPress={onPress}
      hitSlop={4}
      accessibilityLabel={label}
      surfaceStyle={{
        width: NAV_BUTTON_SIZE,
        height: NAV_BUTTON_SIZE,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons
        name={icon}
        size={NAV_ICON_SIZE}
        color={theme.colors.textPrimary}
      />
    </GlassControl>
  );
}
