import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import Box from '@/components/Box';
import SheenSurface from '@/components/SheenSurface';
import SkeletonBar from '@/components/SkeletonBar';
import Text from '@/components/Text';
import { FITNESS_SERIES_COLORS } from '@/components/fitness/fitnessSeriesColors';
import { useAppTheme, withAlpha } from '@/constants/theme';
import type { ShownTodayCardsState } from '@/hooks/home/useTodayCards';
import { useSurfaceTreatment } from '@/hooks/useSurfaceTreatment';
import { type FitnessCardContent, formatFitnessCard } from '@/lib/fitness';
import type { FitnessChartSeries } from '@/lib/fitnessChart';
import { useRouter } from 'expo-router';

type TileAlphas = Record<'tint' | 'border' | 'topEdge', number>;

const TILE_ALPHAS: Record<
  FitnessChartSeries,
  Record<'lit' | 'muted', TileAlphas>
> = {
  fitness: {
    lit: { tint: 0.54, border: 0.45, topEdge: 0.8 },
    muted: { tint: 0.22, border: 0.2, topEdge: 0.32 },
  },
  fatigue: {
    lit: { tint: 0.34, border: 0.3, topEdge: 0.65 },
    muted: { tint: 0.15, border: 0.15, topEdge: 0.27 },
  },
  form: {
    lit: { tint: 0.25, border: 0.22, topEdge: 0.57 },
    muted: { tint: 0.1, border: 0.12, topEdge: 0.22 },
  },
};

const NUMBER_TYPE = {
  fitness: { variant: 'display-xl', maxFontSizeMultiplier: 1.2 },
  fatigue: { variant: 'h3', maxFontSizeMultiplier: 2 },
  form: { variant: 'h3', maxFontSizeMultiplier: 2 },
} as const satisfies Record<
  FitnessChartSeries,
  Pick<ComponentProps<typeof Text>, 'variant' | 'maxFontSizeMultiplier'>
>;

type TileProps = {
  series: FitnessChartSeries;
  content: FitnessCardContent | null;
};

const NUMBER_PLACEHOLDER = '00';

const TABULAR_FIGURES = { fontVariant: ['tabular-nums' as const] };

export default function FitnessCard({
  state,
}: {
  state: ShownTodayCardsState;
}) {
  const { t } = useTranslation(undefined, { keyPrefix: 'fitness' });
  const router = useRouter();

  if (state.status === 'loading') {
    return (
      <SheenSurface
        padding="sm"
        accessible
        accessibilityLabel={t('loading')}
        accessibilityState={{ busy: true }}
      >
        <Tiles content={null} />
      </SheenSurface>
    );
  }

  const content = formatFitnessCard(state.fitness, {
    values: shown => t('cardLabel', shown),
    noValue: t('cardLabelNoValue'),
  });

  return (
    <Pressable
      onPress={() => router.push('/fitness')}
      accessibilityRole="button"
      accessibilityLabel={content.label}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
    >
      <SheenSurface padding="sm">
        <Tiles content={content} />
        {!content.hasData && (
          <Text
            variant="body-s-regular"
            color="textSecondary"
            textAlign="center"
            marginTop="sm"
            marginBottom="xs"
          >
            {t('noValueToday')}
          </Text>
        )}
      </SheenSurface>
    </Pressable>
  );
}

function Tiles({ content }: { content: FitnessCardContent | null }) {
  return (
    <Box flexDirection="row" gap="sm">
      <Box flex={1}>
        <LeadTile content={content} />
      </Box>
      <Box flex={1} gap="sm">
        <SideTile series="fatigue" content={content} />
        <SideTile series="form" content={content} />
      </Box>
    </Box>
  );
}

function LeadTile({ content }: { content: FitnessCardContent | null }) {
  return (
    <TileSurface
      series="fitness"
      muted={!content?.hasData}
      flexGrow={1}
      alignItems="center"
      justifyContent="center"
      paddingVertical="lg"
      paddingHorizontal="sm"
    >
      <TileNumber series="fitness" content={content} />
      <TileLabel series="fitness" content={content} />
    </TileSurface>
  );
}

function SideTile({ series, content }: TileProps) {
  return (
    <TileSurface
      series={series}
      muted={!content?.hasData}
      flexGrow={1}
      flexDirection="row"
      flexWrap="wrap"
      alignContent="center"
      alignItems="center"
      justifyContent="space-between"
      columnGap="sm"
      paddingVertical="xs"
      paddingHorizontal="md"
    >
      <TileLabel series={series} content={content} />
      <TileNumber series={series} content={content} />
    </TileSurface>
  );
}

function TileNumber({ series, content }: TileProps) {
  return (
    <TileText
      loading={content === null}
      {...NUMBER_TYPE[series]}
      color={content?.hasData ? 'textPrimary' : 'textSecondary'}
      style={TABULAR_FIGURES}
    >
      {content?.values[series] ?? NUMBER_PLACEHOLDER}
    </TileText>
  );
}

function TileLabel({ series, content }: TileProps) {
  const { t } = useTranslation(undefined, { keyPrefix: 'fitness' });

  return (
    <TileText
      loading={content === null}
      variant="body-xs-regular"
      color="textSecondary"
    >
      {t(`labels.${series}`)}
    </TileText>
  );
}

function TileSurface({
  series,
  muted,
  ...props
}: Omit<ComponentProps<typeof Box>, 'style'> & {
  series: FitnessChartSeries;
  muted: boolean;
}) {
  const { colors } = useAppTheme();
  const { paint, hairlineStrong } = useSurfaceTreatment({ kind: 'sheen' });
  const color = colors[FITNESS_SERIES_COLORS[series]];
  const { tint, border, topEdge } =
    TILE_ALPHAS[series][muted ? 'muted' : 'lit'];
  const topEdgeColor = withAlpha(color, topEdge);

  return (
    <Box
      {...props}
      borderRadius="md"
      borderWidth={1}
      backgroundColor="bgPrimary"
      style={[
        {
          borderColor: hairlineStrong ? topEdgeColor : withAlpha(color, border),
          borderTopColor: topEdgeColor,
        },
        paint === 'gradient' && {
          experimental_backgroundImage: `radial-gradient(ellipse 100% 100% at top, ${withAlpha(color, tint)} 0%, ${withAlpha(color, 0)} 100%)`,
          experimental_backgroundRepeat: 'no-repeat',
        },
      ]}
    />
  );
}

function TileText({
  loading,
  ...props
}: ComponentProps<typeof Text> & { loading: boolean }) {
  if (!loading) return <Text textAlign="center" {...props} />;

  return (
    <Box>
      <Text textAlign="center" {...props} color="transparent" />
      <Box
        position="absolute"
        top={0}
        right={0}
        bottom={0}
        left={0}
        justifyContent="center"
      >
        <SkeletonBar width="100%" height="60%" />
      </Box>
    </Box>
  );
}
