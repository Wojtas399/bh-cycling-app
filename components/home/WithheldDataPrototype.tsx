// PROTOTYPE for #531 "Telling the athlete about withheld data". Throwaway, never merge.
// Three variants on Home, switched by ?variant= (A, B, C) through the floating bar.
// Mock data: one withheld Garmin Activity and Wellness with withheld sleep + HRV.
import { type ReactNode, useState } from 'react';
import { Pressable, TouchableOpacity } from 'react-native';

import BottomSheet from '@/components/BottomSheet';
import Box from '@/components/Box';
import Button from '@/components/Button';
import SheenSurface from '@/components/SheenSurface';
import Text from '@/components/Text';
import { useAppTheme } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';

const VARIANTS = [
  { key: 'A', name: 'Na kafelku' },
  { key: 'B', name: 'Jeden baner' },
  { key: 'C', name: 'Ekran wyjaśnienia' },
];

const FIT_UPLOAD_URL = 'https://intervals.icu/activities';

const mock = {
  activity: { source: 'Garmin', startTime: '07:12', day: 'Dziś' },
  wellness: [
    { key: 'Waga', value: '72,4 kg', withheld: false },
    { key: 'Sen', value: null, withheld: true },
    { key: 'HRV', value: null, withheld: true },
    { key: 'Tętno spoczynkowe', value: '48 bpm', withheld: false },
  ],
};

const copy = {
  tileTitle: 'Aktywność z Garmina',
  why: 'Intervals.icu nie udostępnia innym aplikacjom danych, które dostało z Garmina, więc BH Cycling nie zna czasu, mocy ani tętna.',
  wellnessWhy:
    'Sen i HRV pochodzą z Garmina, a Intervals.icu ich nie udostępnia.',
  connect: 'Połącz z Garmin Connect™',
  connectHint:
    'Nowe aktywności z Garmina trafią do BH Cycling bezpośrednio. Te sprzed połączenia zostaną bez danych.',
  upload: 'Wgraj plik FIT w Intervals.icu',
  uploadHint: 'Plik wgrany ręcznie Intervals.icu udostępnia normalnie.',
};

export function useWithheldPrototypeVariant() {
  const { variant } = useLocalSearchParams<{ variant?: string }>();

  return VARIANTS.some(v => v.key === variant) ? variant! : 'A';
}

export function WithheldDataPrototype() {
  const variant = useWithheldPrototypeVariant();

  return (
    <Box gap="md">
      <Text variant="body-s-medium" color="warning">
        PROTOTYP #531 · wariant {variant}
      </Text>
      {variant === 'A' && <VariantA />}
      {variant === 'B' && <VariantB />}
      {variant === 'C' && <VariantC />}
    </Box>
  );
}

function VariantA() {
  const theme = useAppTheme();
  const [sheet, setSheet] = useState(false);

  return (
    <>
      <Pressable onPress={() => setSheet(true)}>
        <SheenSurface padding="base">
          <Box flexDirection="row" alignItems="center" gap="sm">
            <Ionicons
              name="bicycle"
              size={16}
              color={theme.colors.workoutDone}
            />
            <Text variant="body-l-semibold" style={{ flex: 1 }}>
              {copy.tileTitle}
            </Text>
            <Text variant="body-s-regular" color="textSecondary">
              {mock.activity.day}
            </Text>
          </Box>
          <Box flexDirection="row" alignItems="center" gap="xs" marginTop="xs">
            <Ionicons
              name="eye-off-outline"
              size={14}
              color={theme.colors.textTertiary}
            />
            <Text variant="body-s-regular" color="textSecondary">
              {`${mock.activity.startTime} · Intervals.icu nie udostępnia danych`}
            </Text>
          </Box>
        </SheenSurface>
      </Pressable>

      <WellnessMock
        renderMissing={() => (
          <Pressable onPress={() => setSheet(true)} hitSlop={8}>
            <Box flexDirection="row" alignItems="center" gap="xs">
              <Text variant="body-s-medium" color="textTertiary">
                —
              </Text>
              <Ionicons
                name="information-circle-outline"
                size={16}
                color={theme.colors.textTertiary}
              />
            </Box>
          </Pressable>
        )}
      />

      <BottomSheet
        visible={sheet}
        onClose={() => setSheet(false)}
        title="Dane z Garmina"
      >
        <Text variant="body-l-regular" color="textSecondary">
          {copy.why}
        </Text>
        <Box gap="base" marginTop="lg">
          <Routes />
        </Box>
      </BottomSheet>
    </>
  );
}

function VariantB() {
  const theme = useAppTheme();
  const [dismissed, setDismissed] = useState(false);

  return (
    <>
      {!dismissed && (
        <SheenSurface padding="base">
          <Box
            flexDirection="row"
            alignItems="center"
            gap="sm"
            marginBottom="xs"
          >
            <Ionicons
              name="watch-outline"
              size={18}
              color={theme.colors.warning}
            />
            <Text variant="h3">Brakuje danych z Garmina</Text>
          </Box>
          <Text variant="body-s-regular" color="textSecondary">
            Intervals.icu przestało udostępniać aplikacjom dane z Garmina:
            aktywności, sen i HRV. Połącz Garmin Connect™, żeby BH Cycling
            dostawał je bezpośrednio.
          </Text>
          <Box flexDirection="row" gap="sm" marginTop="md">
            <Button variant="primary" placement="content" onPress={() => {}}>
              <Text variant="body-s-medium" color="textInverse">
                Połącz Garmin
              </Text>
            </Button>
            <Button
              variant="secondary"
              placement="content"
              onPress={() => setDismissed(true)}
            >
              <Text variant="body-s-medium">Nie teraz</Text>
            </Button>
          </Box>
        </SheenSurface>
      )}

      <SheenSurface padding="base">
        <Box flexDirection="row" alignItems="center" gap="sm">
          <Ionicons
            name="bicycle"
            size={16}
            color={theme.colors.textTertiary}
          />
          <Text
            variant="body-l-semibold"
            color="textSecondary"
            style={{ flex: 1 }}
          >
            {copy.tileTitle}
          </Text>
          <Text variant="body-s-regular" color="textSecondary">
            {mock.activity.day}
          </Text>
        </Box>
        <Text variant="body-s-regular" color="textTertiary" marginTop="xs">
          {mock.activity.startTime}
        </Text>
      </SheenSurface>

      <WellnessMock
        renderMissing={() => (
          <Text variant="body-s-medium" color="textTertiary">
            —
          </Text>
        )}
      />

      {dismissed && (
        <Text variant="body-s-regular" color="textTertiary">
          (Po „Nie teraz” baner wraca dopiero w Ustawieniach → Źródła danych.)
        </Text>
      )}
    </>
  );
}

function VariantC() {
  const theme = useAppTheme();
  const [screen, setScreen] = useState(false);

  if (screen) {
    return (
      <Box gap="lg">
        <TouchableOpacity onPress={() => setScreen(false)}>
          <Text variant="body-s-medium" color="accent">
            ‹ Wróć
          </Text>
        </TouchableOpacity>
        <Box alignItems="center" gap="sm">
          <Ionicons
            name="lock-closed-outline"
            size={32}
            color={theme.colors.textTertiary}
          />
          <Text variant="h2" textAlign="center">
            Aktywność z Garmina
          </Text>
          <Text variant="body-s-regular" color="textSecondary">
            {`${mock.activity.day}, ${mock.activity.startTime} · Źródło: Garmin Connect`}
          </Text>
        </Box>
        <Text variant="body-l-regular" color="textSecondary">
          {copy.why}
        </Text>
        <Text variant="h3">Jak odzyskać dane</Text>
        <Routes numbered />
      </Box>
    );
  }

  return (
    <>
      <Pressable onPress={() => setScreen(true)}>
        <SheenSurface padding="base">
          <Box flexDirection="row" alignItems="center" gap="sm">
            <Ionicons
              name="bicycle"
              size={16}
              color={theme.colors.workoutDone}
            />
            <Text variant="body-l-semibold" style={{ flex: 1 }}>
              {copy.tileTitle}
            </Text>
            <Ionicons
              name="lock-closed-outline"
              size={14}
              color={theme.colors.textTertiary}
            />
          </Box>
          <Text variant="body-s-regular" color="textSecondary" marginTop="xs">
            {`${mock.activity.startTime} · bez danych`}
          </Text>
        </SheenSurface>
      </Pressable>

      <WellnessMock
        footer={
          <Pressable onPress={() => setScreen(true)}>
            <Text variant="body-s-regular" color="textTertiary" marginTop="xs">
              {`${copy.wellnessWhy} Dowiedz się więcej ›`}
            </Text>
          </Pressable>
        }
        renderMissing={() => (
          <Text variant="body-s-medium" color="textTertiary">
            niedostępne
          </Text>
        )}
      />
    </>
  );
}

function Routes({ numbered = false }: { numbered?: boolean }) {
  return (
    <Box gap="base">
      <RouteRow
        label={numbered ? `1. ${copy.connect}` : copy.connect}
        hint={copy.connectHint}
        onPress={() => {}}
      />
      <RouteRow
        label={numbered ? `2. ${copy.upload}` : copy.upload}
        hint={copy.uploadHint}
        onPress={() => void WebBrowser.openBrowserAsync(FIT_UPLOAD_URL)}
      />
    </Box>
  );
}

function RouteRow({
  label,
  hint,
  onPress,
}: {
  label: string;
  hint: string;
  onPress: () => void;
}) {
  const theme = useAppTheme();

  return (
    <Pressable onPress={onPress}>
      <Box
        flexDirection="row"
        alignItems="center"
        gap="sm"
        paddingTop="md"
        borderTopWidth={1}
        borderColor="borderDefault"
      >
        <Box flex={1}>
          <Text variant="body-s-medium">{label}</Text>
          <Text variant="body-s-regular" color="textSecondary">
            {hint}
          </Text>
        </Box>
        <Ionicons
          name="chevron-forward"
          size={18}
          color={theme.colors.textTertiary}
        />
      </Box>
    </Pressable>
  );
}

function WellnessMock({
  renderMissing,
  footer,
}: {
  renderMissing: () => ReactNode;
  footer?: ReactNode;
}) {
  return (
    <SheenSurface padding="base">
      <Text variant="h3" marginBottom="xs">
        Samopoczucie (mock)
      </Text>
      {mock.wellness.map((row, index) => (
        <Box
          key={row.key}
          flexDirection="row"
          justifyContent="space-between"
          alignItems="center"
          paddingVertical="sm"
          borderTopWidth={index > 0 ? 1 : 0}
          borderColor="borderDefault"
        >
          <Text variant="body-s-regular" color="textSecondary">
            {row.key}
          </Text>
          {row.withheld ? (
            renderMissing()
          ) : (
            <Text variant="body-s-medium">{row.value}</Text>
          )}
        </Box>
      ))}
      {footer}
    </SheenSurface>
  );
}

export function PrototypeSwitcher() {
  const variant = useWithheldPrototypeVariant();

  if (!__DEV__) return null;

  const index = VARIANTS.findIndex(v => v.key === variant);
  const go = (step: number) =>
    router.setParams({
      variant: VARIANTS[(index + step + VARIANTS.length) % VARIANTS.length].key,
    });

  return (
    <Box
      position="absolute"
      bottom={110}
      alignSelf="center"
      flexDirection="row"
      alignItems="center"
      gap="base"
      paddingHorizontal="base"
      paddingVertical="sm"
      borderRadius="lg"
      style={{
        backgroundColor: '#111',
        shadowOpacity: 0.4,
        shadowRadius: 8,
        elevation: 8,
      }}
    >
      <TouchableOpacity onPress={() => go(-1)} hitSlop={12}>
        <Text variant="body-l-semibold" style={{ color: '#fff' }}>
          ‹
        </Text>
      </TouchableOpacity>
      <Text variant="body-s-medium" style={{ color: '#fff' }}>
        {`${variant} (${VARIANTS[index].name})`}
      </Text>
      <TouchableOpacity onPress={() => go(1)} hitSlop={12}>
        <Text variant="body-l-semibold" style={{ color: '#fff' }}>
          ›
        </Text>
      </TouchableOpacity>
    </Box>
  );
}
