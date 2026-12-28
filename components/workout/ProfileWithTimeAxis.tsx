import { useState } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import Svg, { G, Line, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import Box from '@/components/Box';
import Text from '@/components/Text';
import { RANGE_CAP_OPACITY, ZONE_COLORS } from '@/components/WorkoutProfile';
import { useAppTheme } from '@/constants/theme';
import { NOTHING_CROSSED, crossesToJs } from '@/lib/crossesToJs';
import { formatDuration } from '@/lib/formatDuration';
import { formatPower } from '@/lib/formatPower';
import { rampPolygonPoints } from '@/lib/profileBars';
import { type ProfileScale, type StripSegment } from '@/lib/profileCard';
import {
  type PlotStrip,
  Y_LABEL_GUTTER_PX,
  axisLabels,
  plotWidthOf,
  segmentPixels,
  stackXOf,
} from '@/lib/profilePlot';
import { pointerSeconds } from '@/lib/profileReadout';

const LONE_STRIP_PLOT_HEIGHT = 140;

const STACKED_STRIP_PLOT_HEIGHT = 100;

const END_LABEL_CLEARANCE = 6;

const Y_LABEL_GAP_TO_PLOT = 6;

const LABEL_SIZE = 10;

const BASELINE_LIFT_CENTRING_LABEL = 3.5;

const MIN_Y_LABEL_SPACING_PX = 12;

const TIME_LABEL_DURATION_SHARES = [0, 0.25, 0.5, 0.75, 1];

const POINTER_WIDTH = 1;

const TIME_LABEL_HEIGHT = 16;
const STRIP_CAPTION_WITH_GAP_HEIGHT = 20;
const GAP_BETWEEN_STRIPS = 12;

export function profilePlotHeight(stripCount: number): number {
  if (stripCount <= 1) {
    return LONE_STRIP_PLOT_HEIGHT + 2 * END_LABEL_CLEARANCE + TIME_LABEL_HEIGHT;
  }

  const strip =
    STRIP_CAPTION_WITH_GAP_HEIGHT +
    STACKED_STRIP_PLOT_HEIGHT +
    2 * END_LABEL_CLEARANCE;

  return (
    stripCount * strip +
    (stripCount - 1) * GAP_BETWEEN_STRIPS +
    TIME_LABEL_HEIGHT
  );
}

export function flexFillingHeight(fillsHeight: boolean): number | undefined {
  return fillsHeight ? 1 : undefined;
}

export interface ProfileWithTimeAxisProps {
  strips: PlotStrip[];
  scale: ProfileScale;
  durationSeconds: number;
  width: number;
  accessibilityLabel: string;
  pointerShown: boolean;
  onScrub: (pointerSeconds: number) => void;
  fillsHeight?: boolean;
  testID?: string;
}

export default function ProfileWithTimeAxis({
  strips,
  scale,
  durationSeconds,
  width,
  accessibilityLabel,
  pointerShown,
  onScrub,
  fillsHeight = false,
  testID,
}: ProfileWithTimeAxisProps) {
  const { colors } = useAppTheme();
  const flex = flexFillingHeight(fillsHeight);
  const plotWidth = plotWidthOf(width);

  const pointerX = useSharedValue(Y_LABEL_GUTTER_PX);
  const lastCrossedColumn = useSharedValue(NOTHING_CROSSED);

  function scrubToColumn(column: number) {
    onScrub(pointerSeconds(column, plotWidth, durationSeconds));
  }

  function moveTo(x: number) {
    'worklet';
    const column = Math.round(
      Math.min(Math.max(x - Y_LABEL_GUTTER_PX, 0), plotWidth),
    );

    pointerX.set(stackXOf(column));

    if (crossesToJs(column, lastCrossedColumn)) {
      scheduleOnRN(scrubToColumn, column);
    }
  }

  const pan = Gesture.Pan()
    .activeOffsetX([-6, 6])
    .failOffsetY([-12, 12])
    .onStart(event => {
      lastCrossedColumn.set(NOTHING_CROSSED);
      moveTo(event.x);
    })
    .onUpdate(event => {
      moveTo(event.x);
    });

  const pointerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: pointerX.get() - POINTER_WIDTH / 2 }],
  }));

  return (
    <Box
      flex={flex}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      testID={testID}
    >
      <View style={{ flex }} importantForAccessibility="no-hide-descendants">
        <GestureDetector gesture={pan}>
          <View style={{ flex }}>
            <Strips
              strips={strips}
              scale={scale}
              durationSeconds={durationSeconds}
              width={width}
              fillsHeight={fillsHeight}
            />
            <Animated.View
              pointerEvents="none"
              style={[
                {
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: 0,
                  width: POINTER_WIDTH,
                  backgroundColor: colors.textPrimary,
                  opacity: pointerShown ? 1 : 0,
                },
                pointerStyle,
              ]}
            />
          </View>
        </GestureDetector>
        <Box
          flexDirection="row"
          justifyContent="space-between"
          style={{ marginLeft: Y_LABEL_GUTTER_PX }}
        >
          {TIME_LABEL_DURATION_SHARES.map(share => (
            <Text key={share} variant="body-xs-regular" color="textTertiary">
              {formatDuration(durationSeconds * share)}
            </Text>
          ))}
        </Box>
      </View>
    </Box>
  );
}

function Strips({
  strips,
  scale,
  durationSeconds,
  width,
  fillsHeight,
}: {
  strips: PlotStrip[];
  scale: ProfileScale;
  durationSeconds: number;
  width: number;
  fillsHeight: boolean;
}) {
  const captionsTellStripsApart = strips.length > 1;
  const flex = flexFillingHeight(fillsHeight);
  const fixedHeight =
    strips.length > 1 ? STACKED_STRIP_PLOT_HEIGHT : LONE_STRIP_PLOT_HEIGHT;

  return (
    <Box flex={flex} gap="md">
      {strips.map(({ segments, caption }) => (
        <Box key={caption} flex={flex} gap="xs">
          {captionsTellStripsApart && (
            <Text
              variant="body-xs-medium"
              color="textSecondary"
              style={{ marginLeft: Y_LABEL_GUTTER_PX }}
            >
              {caption}
            </Text>
          )}
          {fillsHeight ? (
            <StripPlotFillingHeight
              segments={segments}
              scale={scale}
              durationSeconds={durationSeconds}
              width={width}
            />
          ) : (
            <StripPlot
              segments={segments}
              scale={scale}
              durationSeconds={durationSeconds}
              width={width}
              height={fixedHeight}
            />
          )}
        </Box>
      ))}
    </Box>
  );
}

function StripPlotFillingHeight(props: Omit<StripPlotProps, 'height'>) {
  const [roomHeight, setRoomHeight] = useState(0);
  const height = roomHeight - 2 * END_LABEL_CLEARANCE;

  return (
    <View
      style={{ flex: 1 }}
      onLayout={({ nativeEvent: { layout } }) => setRoomHeight(layout.height)}
    >
      {height > 0 && <StripPlot {...props} height={height} />}
    </View>
  );
}

interface StripPlotProps {
  segments: StripSegment[];
  scale: ProfileScale;
  durationSeconds: number;
  width: number;
  height: number;
}

function StripPlot({
  segments,
  scale,
  durationSeconds,
  width,
  height,
}: StripPlotProps) {
  const { colors } = useAppTheme();
  const plotWidth = plotWidthOf(width);
  const yOf = (value: number) =>
    END_LABEL_CLEARANCE + (1 - value / scale.ceiling) * height;
  const label = (value: number) => formatPower(scale.unit, value);

  return (
    <Svg width={width} height={height + 2 * END_LABEL_CLEARANCE}>
      {scale.gridlines.map(value => (
        <Line
          key={value}
          x1={Y_LABEL_GUTTER_PX}
          x2={width}
          y1={yOf(value)}
          y2={yOf(value)}
          stroke={colors.hairlineStrong}
          strokeWidth={0.5}
          strokeDasharray="3 3"
        />
      ))}
      <Line
        x1={Y_LABEL_GUTTER_PX}
        x2={width}
        y1={yOf(0)}
        y2={yOf(0)}
        stroke={colors.hairline}
      />
      {axisLabels(scale, height, MIN_Y_LABEL_SPACING_PX).map(value => (
        <SvgText
          key={value}
          x={Y_LABEL_GUTTER_PX - Y_LABEL_GAP_TO_PLOT}
          y={yOf(value) + BASELINE_LIFT_CENTRING_LABEL}
          fill={colors.textTertiary}
          fontSize={LABEL_SIZE}
          textAnchor="end"
        >
          {label(value)}
        </SvgText>
      ))}
      {segments.map(
        ({ startSeconds, endSeconds, lowOnScale, highOnScale, zone, ramp }) => {
          const { x: xInPlot, width: barWidth } = segmentPixels(
            { startSeconds, endSeconds },
            durationSeconds,
            plotWidth,
          );
          const x = stackXOf(xInPlot);
          const color = colors[ZONE_COLORS[zone]];

          if (ramp) {
            const points = rampPolygonPoints({
              x,
              width: barWidth,
              bottom: yOf(0),
              startY: yOf(ramp.startOnScale),
              endY: yOf(ramp.endOnScale),
            });

            return <Polygon key={startSeconds} points={points} fill={color} />;
          }

          return (
            <G key={startSeconds}>
              <Rect
                x={x}
                width={barWidth}
                y={yOf(highOnScale)}
                height={yOf(lowOnScale) - yOf(highOnScale)}
                fill={color}
                opacity={RANGE_CAP_OPACITY}
              />
              <Rect
                x={x}
                width={barWidth}
                y={yOf(lowOnScale)}
                height={yOf(0) - yOf(lowOnScale)}
                fill={color}
              />
            </G>
          );
        },
      )}
    </Svg>
  );
}
