import { useMemo } from 'react';
import type { ViewStyle } from 'react-native';

import Box from '@/components/Box';
import CappedText from '@/components/CappedText';
import ComplianceIndicator from '@/components/ComplianceIndicator';
import GarminDeviceLine from '@/components/GarminDeviceLine';
import Tappable from '@/components/Tappable';
import Text from '@/components/Text';
import WorkoutProfile from '@/components/WorkoutProfile';
import WorkoutStatusDot from '@/components/WorkoutStatusDot';
import { useCalendarWords } from '@/components/calendar/useCalendarWords';
import RaceMedal from '@/components/race/RaceMedal';
import { useAppTheme } from '@/constants/theme';
import { useLargeText } from '@/hooks/useLargeText';
import { useToday } from '@/hooks/useToday';
import { bleedHitArea, bleedPastVerticalPadding } from '@/lib/bleed';
import type { CalendarItemsByDate } from '@/lib/calendarItems';
import {
  type CalendarPressTarget,
  type ItemRow,
  type MoreNotesRow,
  type WeekDay,
  type WeekNoteRow,
  type WeekRow,
  weekView,
} from '@/lib/calendarViewModels';
import { noteFill } from '@/lib/noteColors';
import type { Note } from '@/lib/notes';

const RAIL_WIDTH = 44;
const DAY_PADDING_VERTICAL = 'md';
const DAY_NUMBER_SQUARE = { width: 40, height: 36 };
const LARGEST_FONT_SCALE_FITTING_RAIL = 1.15;
const ROW_MIN_TAP_TARGET_HEIGHT = 44;
const MINI_PROFILE = { width: 54, height: 14 };
const MARKER_SIZE = 8;
const NOTE_LANE_LINE_WIDTH = 3;
const NOTE_LANE_GAP = 3;
const NOTE_LINE_INSET_ON_ITS_FIRST_OR_LAST_DAY = 14;
const SCREEN_READER_REACHES_RAIL_AND_ROWS_ONE_BY_ONE = {
  accessible: false,
} as const;

type OnPress = (target: CalendarPressTarget) => void;

export interface CalendarWeekAgendaProps {
  week: Date;
  itemsByDate: CalendarItemsByDate;
  notes: Note[];
  onPress: OnPress;
}

export default function CalendarWeekAgenda({
  week,
  itemsByDate,
  notes,
  onPress,
}: CalendarWeekAgendaProps) {
  const words = useCalendarWords();
  const today = useToday();
  const { laneCount, days } = useMemo(
    () => weekView(week, { itemsByDate, notes }, today, words),
    [week, itemsByDate, notes, today, words],
  );

  return (
    <Box testID="calendar-week-agenda">
      {days.map((day, index) => (
        <Tappable
          shrinksOnPress={false}
          key={day.date}
          onPress={() => onPress(day.press)}
          {...SCREEN_READER_REACHES_RAIL_AND_ROWS_ONE_BY_ONE}
          testID={`calendar-day-${day.date}`}
        >
          <Box
            flexDirection="row"
            paddingVertical={DAY_PADDING_VERTICAL}
            borderTopWidth={index === 0 ? 0 : 1}
            borderColor="hairline"
          >
            <NoteLanes weekLaneCount={laneCount} crossings={day.crossings} />

            <DateRail day={day} onPress={() => onPress(day.press)} />

            <Box flex={1} minWidth={0} marginLeft="md">
              {day.rows.map((row, i) => (
                <Box
                  key={row.key}
                  borderTopWidth={i === 0 ? 0 : 1}
                  borderColor="hairline"
                >
                  <WeekRowView row={row} onPress={onPress} />
                </Box>
              ))}
            </Box>
          </Box>
        </Tappable>
      ))}
    </Box>
  );
}

function WeekRowView({ row, onPress }: { row: WeekRow; onPress: OnPress }) {
  switch (row.kind) {
    case 'note':
      return <NoteRowButton row={row} onPress={() => onPress(row.press)} />;
    case 'moreNotes':
      return <MoreNotesButton row={row} onPress={() => onPress(row.press)} />;
    case 'item':
      return <ItemRowView row={row} onPress={onPress} />;
    case 'rest':
      return <RestRow text={row.text} />;
  }
}

interface NoteLanesProps {
  weekLaneCount: number;
  crossings: WeekDay['crossings'];
}

function NoteLanes({ weekLaneCount, crossings }: NoteLanesProps) {
  const { spacing } = useAppTheme();

  if (weekLaneCount === 0) return null;

  return (
    <Box
      width={weekLaneCount * (NOTE_LANE_LINE_WIDTH + NOTE_LANE_GAP)}
      style={bleedPastVerticalPadding(spacing[DAY_PADDING_VERTICAL])}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {crossings.map(({ note, lane, starts, ends }) => (
        <Box
          key={note.id}
          position="absolute"
          width={NOTE_LANE_LINE_WIDTH}
          borderRadius="full"
          style={{
            left: lane * (NOTE_LANE_LINE_WIDTH + NOTE_LANE_GAP),
            top: starts ? NOTE_LINE_INSET_ON_ITS_FIRST_OR_LAST_DAY : 0,
            bottom: ends ? NOTE_LINE_INSET_ON_ITS_FIRST_OR_LAST_DAY : 0,
            backgroundColor: noteFill(note.color),
          }}
        />
      ))}
    </Box>
  );
}

interface DateRailProps {
  day: WeekDay;
  onPress: () => void;
}

function DateRail({
  day: { weekday, dayOfMonth, isToday, railLabel, railHint },
  onPress,
}: DateRailProps) {
  const { colors, spacing } = useAppTheme();

  return (
    <Tappable
      shrinksOnPress={false}
      onPress={onPress}
      accessibilityRole="header"
      accessibilityLabel={railLabel}
      accessibilityHint={railHint}
      style={{
        width: RAIL_WIDTH,
        alignItems: 'center',
        ...bleedHitArea(spacing[DAY_PADDING_VERTICAL]),
      }}
    >
      <CappedText
        variant="body-xs-medium"
        largestFontScale={1.5}
        color={isToday ? 'textPrimary' : 'textSecondary'}
        style={{ letterSpacing: 0.5 }}
      >
        {weekday}
      </CappedText>
      <Box
        marginTop="xs"
        width={DAY_NUMBER_SQUARE.width}
        height={DAY_NUMBER_SQUARE.height}
        alignItems="center"
        justifyContent="center"
        borderRadius="lg"
        style={
          isToday ? { backgroundColor: colors.interactiveDefault } : undefined
        }
      >
        <CappedText
          variant="h2"
          largestFontScale={LARGEST_FONT_SCALE_FITTING_RAIL}
          color={isToday ? 'textInverse' : 'textPrimary'}
        >
          {dayOfMonth}
        </CappedText>
      </Box>
    </Tappable>
  );
}

function RestRow({ text }: { text: string }) {
  return (
    <Box minHeight={ROW_MIN_TAP_TARGET_HEIGHT} justifyContent="center">
      <Text variant="body-s-regular" color="textTertiary">
        {text}
      </Text>
    </Box>
  );
}

function ItemRowView({ row, onPress }: { row: ItemRow; onPress: OnPress }) {
  const { press } = row;
  const content = <ItemRowContent row={row} />;

  if (!press) {
    return (
      <Box
        accessible
        accessibilityLabel={row.label}
        minHeight={ROW_MIN_TAP_TARGET_HEIGHT}
        justifyContent="center"
      >
        {content}
      </Box>
    );
  }

  return (
    <Tappable
      shrinksOnPress={false}
      onPress={() => onPress(press)}
      accessibilityRole="button"
      accessibilityLabel={row.label}
      style={rowStyle({ justifyContent: 'center' })}
    >
      {content}
    </Tappable>
  );
}

function ItemRowContent({
  row: { display, title, garminDevice, figures, press },
}: {
  row: ItemRow;
}) {
  const largeText = useLargeText();
  const figuresUnderTitle = largeText || press?.kind === 'withheldActivity';
  const figuresText = figures !== undefined && (
    <Text
      variant="body-xs-regular"
      color="textSecondary"
      marginLeft={figuresUnderTitle ? undefined : 'sm'}
      style={{ fontVariant: ['tabular-nums'] }}
    >
      {figures}
    </Text>
  );

  return (
    <Box flexDirection="row" alignItems="center">
      <RowMarker display={display} />
      <Box flex={1} marginLeft="sm">
        <Text variant="body-s-medium" numberOfLines={1}>
          {title}
        </Text>
        {garminDevice !== undefined && (
          <GarminDeviceLine device={garminDevice} />
        )}
        {figuresUnderTitle && figuresText}
      </Box>
      {display.kind === 'workout' &&
        display.blocks.length > 0 &&
        !largeText && (
          <Box
            width={MINI_PROFILE.width}
            marginLeft="sm"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <WorkoutProfile
              blocks={display.blocks}
              height={MINI_PROFILE.height}
            />
          </Box>
        )}
      {display.kind === 'workout' && display.compliance !== undefined && (
        <Box marginLeft="sm">
          <ComplianceIndicator
            value={display.compliance}
            size="row"
            accessible={false}
          />
        </Box>
      )}
      {!figuresUnderTitle && figuresText}
    </Box>
  );
}

function RowMarker({ display }: { display: ItemRow['display'] }) {
  switch (display.kind) {
    case 'workout':
      return <WorkoutStatusDot status={display.status} size={MARKER_SIZE} />;
    case 'activity':
      return <ActivityRing />;
    case 'race':
      return (
        <Box flexDirection="row" alignItems="center" gap="xs">
          {display.paired && (
            <WorkoutStatusDot status="completed" size={MARKER_SIZE} />
          )}
          <RaceMedal priority={display.priority} size={14} />
        </Box>
      );
  }
}

function ActivityRing() {
  return (
    <Box
      width={MARKER_SIZE}
      height={MARKER_SIZE}
      borderRadius="full"
      borderColor="textSecondary"
      style={{ borderWidth: 1.5 }}
    />
  );
}

interface NoteRowButtonProps {
  row: WeekNoteRow;
  onPress: () => void;
}

function NoteRowButton({ row, onPress }: NoteRowButtonProps) {
  const fill = noteFill(row.note.color);

  return (
    <Tappable
      shrinksOnPress={false}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={row.label}
      style={rowStyle({ flexDirection: 'row', alignItems: 'center' })}
    >
      {!row.multiDay && (
        <Box
          width={MARKER_SIZE}
          height={MARKER_SIZE}
          borderRadius="full"
          marginRight="sm"
          style={{ backgroundColor: fill }}
        />
      )}
      <Text
        variant="body-s-medium"
        color="textPrimary"
        numberOfLines={1}
        style={[{ flexShrink: 1 }, row.multiDay && { color: fill }]}
      >
        {row.title}
      </Text>
      {row.multiDay && (
        <Text variant="body-xs-regular" color="textSecondary" marginLeft="sm">
          {row.shortRange}
        </Text>
      )}
    </Tappable>
  );
}

function MoreNotesButton({
  row: { text, label, hint },
  onPress,
}: {
  row: MoreNotesRow;
  onPress: () => void;
}) {
  return (
    <Tappable
      shrinksOnPress={false}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      style={rowStyle({ justifyContent: 'center' })}
    >
      <Text variant="body-xs-medium" color="textSecondary">
        {text}
      </Text>
    </Tappable>
  );
}

function rowStyle(layout: ViewStyle): ViewStyle {
  return { minHeight: ROW_MIN_TAP_TARGET_HEIGHT, ...layout };
}
