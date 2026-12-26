import type { ComponentProps, ReactNode } from 'react';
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
  fatigue: { variant: 'h2', maxFontSizeMultiplier: 2 },
  form: { variant: 'h2', maxFontSizeMultiplier: 2 },
} as const satisfies Record<
  FitnessChartSeries,
  Pick<ComponentProps<typeof Text>, 'variant' | 'maxFontSizeMultiplier'>
>;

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
    <Box gap="sm">
      <Tile series="fitness" content={content} />
      <Box flexDirection="row" gap="sm">
        <Tile series="fatigue" content={content} flex={1} />
        <Tile series="form" content={content} flex={1} />
      </Box>
    </Box>
  );
}

function Tile({
  series,
  content,
  flex,
}: {
  series: FitnessChartSeries;
  content: FitnessCardContent | null;
  flex?: number;
}) {
  const { t } = useTranslation(undefined, { keyPrefix: 'fitness' });
  const loading = content === null;
  const muted = !content?.hasData;

  return (
    <TileSurface series={series} muted={muted} flex={flex}>
      <TileText
        loading={loading}
        {...NUMBER_TYPE[series]}
        color={muted ? 'textSecondary' : 'textPrimary'}
        style={TABULAR_FIGURES}
      >
        {content?.values[series] ?? NUMBER_PLACEHOLDER}
      </TileText>
      <TileText
        loading={loading}
        variant="body-xs-regular"
        color="textSecondary"
      >
        {t(`labels.${series}`)}
      </TileText>
    </TileSurface>
  );
}

function TileSurface({
  series,
  muted,
  flex,
  children,
}: {
  series: FitnessChartSeries;
  muted: boolean;
  flex?: number;
  children: ReactNode;
}) {
  const { colors } = useAppTheme();
  const { paint, hairlineStrong } = useSurfaceTreatment({ kind: 'sheen' });
  const color = colors[FITNESS_SERIES_COLORS[series]];
  const { tint, border, topEdge } =
    TILE_ALPHAS[series][muted ? 'muted' : 'lit'];
  const topEdgeColor = withAlpha(color, topEdge);

  return (
    <Box
      flex={flex}
      alignItems="center"
      justifyContent="center"
      paddingVertical="md"
      paddingHorizontal="sm"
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
    >
      {children}
    </Box>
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
