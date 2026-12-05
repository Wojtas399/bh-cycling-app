// PROTOTYPE for #537 "Garmin attribution in the app". Throwaway, never merge.
// Three variants on Home, switched by ?variant= (A, B, C) through the floating bar.
// Mock data: one Activity from the Garmin Connection, one Garmin-device Activity
// that Intervals.icu still shares (source UPLOAD, device_name "Garmin Edge 540"),
// Wellness with sleep + HRV from the Garmin Connection, and Fitness/Fatigue/Form.
import { useState } from 'react';
import { Pressable, TouchableOpacity } from 'react-native';

import Box from '@/components/Box';
import SheenSurface from '@/components/SheenSurface';
import Text from '@/components/Text';
import { useAppTheme } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';

const VARIANTS = [
  { key: 'A', name: 'Linia pod tytułem' },
  { key: 'B', name: 'Plakietka przy tytule' },
  { key: 'C', name: 'Nagłówek sekcji' },
];

const activities = [
  {
    title: 'Sweet spot 3×12',
    meta: '07:12 · 1:24 h · 212 W',
    device: 'Garmin Edge 840',
    via: 'Połączenie z Garminem',
  },
  {
    title: 'Jazda regeneracyjna',
    meta: 'Wczoraj 17:40 · 0:55 h · 148 W',
    device: 'Garmin Edge 540',
    via: 'Intervals.icu (plik FIT)',
  },
];

const wellness = [
  { key: 'Waga', value: '72,4 kg', device: null },
  { key: 'Sen', value: '7 h 32 min', device: 'Garmin Forerunner 265' },
  { key: 'HRV', value: '64 ms', device: 'Garmin Forerunner 265' },
  {
    key: 'Tętno spoczynkowe',
    value: '48 bpm',
    device: 'Garmin Forerunner 265',
  },
];

const DERIVED = 'Częściowo na podstawie danych z urządzeń Garmin';

function useVariant() {
  const { variant } = useLocalSearchParams<{ variant?: string }>();

  return VARIANTS.some(v => v.key === variant) ? variant! : 'A';
}

export function GarminAttributionPrototype() {
  const variant = useVariant();
  const [details, setDetails] = useState<number | null>(null);

  return (
    <Box gap="md">
      <Text variant="body-s-medium" color="warning">
        PROTOTYP #537 · wariant {variant} · tapnij aktywność
      </Text>
      {details === null ? (
        <>
          <ActivityList variant={variant} onOpen={setDetails} />
          <WellnessMock variant={variant} />
          <FitnessMock variant={variant} />
          <ConnectRow />
        </>
      ) : (
        <DetailsMock
          variant={variant}
          index={details}
          onBack={() => setDetails(null)}
        />
      )}
    </Box>
  );
}

function ActivityList({
  variant,
  onOpen,
}: {
  variant: string;
  onOpen: (index: number) => void;
}) {
  return (
    <Box gap="sm">
      {variant === 'C' && (
        <SectionHeader
          text={`Aktywności · ${activities.map(a => a.device).join(', ')}`}
        />
      )}
      {activities.map((activity, index) => (
        <Pressable key={activity.title} onPress={() => onOpen(index)}>
          <SheenSurface padding="base">
            <TitleRow
              variant={variant}
              title={activity.title}
              device={activity.device}
            />
            {variant === 'A' && <DeviceLine device={activity.device} />}
            <Text variant="body-s-regular" color="textSecondary" marginTop="xs">
              {activity.meta}
            </Text>
          </SheenSurface>
        </Pressable>
      ))}
    </Box>
  );
}

function DetailsMock({
  variant,
  index,
  onBack,
}: {
  variant: string;
  index: number;
  onBack: () => void;
}) {
  const activity = activities[index];

  return (
    <Box gap="md">
      <TouchableOpacity onPress={onBack}>
        <Text variant="body-s-medium" color="accent">
          ‹ Wróć (Activity Details, mock)
        </Text>
      </TouchableOpacity>
      <Box gap="xs">
        {variant === 'B' ? (
          <Box flexDirection="row" alignItems="center" gap="sm" flexWrap="wrap">
            <Text variant="h2">{activity.title}</Text>
            <Badge device={activity.device} />
          </Box>
        ) : (
          <Text variant="h2">{activity.title}</Text>
        )}
        {variant === 'A' && <DeviceLine device={activity.device} />}
        <Text variant="body-s-regular" color="textSecondary">
          {activity.meta}
        </Text>
        {variant === 'C' && (
          <Box
            flexDirection="row"
            justifyContent="space-between"
            paddingTop="sm"
            marginTop="xs"
            borderTopWidth={1}
            borderColor="borderDefault"
          >
            <Text variant="body-s-regular" color="textSecondary">
              Źródło
            </Text>
            <Text variant="body-s-medium">{activity.device}</Text>
          </Box>
        )}
      </Box>
      <SheenSurface padding="base">
        <Text variant="body-s-regular" color="textTertiary">
          (wykres mocy, strefy, mapa… jak dziś)
        </Text>
      </SheenSurface>
      <Text variant="body-s-regular" color="textTertiary">
        {`Dane przyszły przez: ${activity.via}. Atrybucja wygląda tak samo.`}
      </Text>
    </Box>
  );
}

function WellnessMock({ variant }: { variant: string }) {
  const garminDevices = [
    ...new Set(wellness.flatMap(r => (r.device ? [r.device] : []))),
  ];

  return (
    <SheenSurface padding="base">
      <Box flexDirection="row" alignItems="center" gap="sm">
        <Text variant="h3" style={{ flex: 1 }}>
          Samopoczucie (mock)
        </Text>
        {variant === 'B' && <Badge device={garminDevices.join(', ')} />}
      </Box>
      {(variant === 'A' || variant === 'C') && (
        <DeviceLine device={garminDevices.join(', ')} />
      )}
      {wellness.map((row, index) => (
        <Box
          key={row.key}
          flexDirection="row"
          justifyContent="space-between"
          alignItems="center"
          paddingVertical="sm"
          borderTopWidth={index > 0 ? 1 : 0}
          borderColor="borderDefault"
          marginTop={index === 0 ? 'xs' : undefined}
        >
          <Text variant="body-s-regular" color="textSecondary">
            {row.key}
          </Text>
          <Text variant="body-s-medium">{row.value}</Text>
        </Box>
      ))}
    </SheenSurface>
  );
}

function FitnessMock({ variant }: { variant: string }) {
  const theme = useAppTheme();

  return (
    <SheenSurface padding="base">
      {variant === 'B' ? (
        <Box flexDirection="row" alignItems="center" gap="sm">
          <Text variant="h3" style={{ flex: 1 }}>
            Forma (mock)
          </Text>
          <Badge device="Garmin" />
        </Box>
      ) : (
        <Text variant="h3">Forma (mock)</Text>
      )}
      {variant !== 'B' && (
        <Box flexDirection="row" alignItems="center" gap="xs" marginTop="xs">
          <Ionicons
            name="watch-outline"
            size={14}
            color={theme.colors.textTertiary}
          />
          <Text variant="body-s-regular" color="textSecondary">
            {DERIVED}
          </Text>
        </Box>
      )}
      <Box flexDirection="row" marginTop="md">
        {[
          ['62', 'Kondycja'],
          ['71', 'Zmęczenie'],
          ['−9', 'Forma'],
        ].map(([value, label]) => (
          <Box key={label} flex={1} alignItems="center">
            <Text variant="h2">{value}</Text>
            <Text variant="body-s-regular" color="textSecondary">
              {label}
            </Text>
          </Box>
        ))}
      </Box>
      {variant === 'B' && (
        <Text variant="body-s-regular" color="textTertiary" marginTop="sm">
          {DERIVED}
        </Text>
      )}
    </SheenSurface>
  );
}

function ConnectRow() {
  const theme = useAppTheme();

  return (
    <SheenSurface padding="base">
      <Text variant="body-s-regular" color="textTertiary" marginBottom="xs">
        Ustawienia → Źródła danych (mock, wspólne dla wariantów)
      </Text>
      <Box flexDirection="row" alignItems="center" gap="md">
        <Ionicons
          name="watch-outline"
          size={22}
          color={theme.colors.textPrimary}
        />
        <Box flex={1}>
          <Text variant="body-l-semibold">Garmin Connect™</Text>
          <Text variant="body-s-regular" color="textSecondary">
            Połączono · Edge 840, Forerunner 265
          </Text>
        </Box>
        <Ionicons
          name="chevron-forward"
          size={18}
          color={theme.colors.textTertiary}
        />
      </Box>
    </SheenSurface>
  );
}

function TitleRow({
  variant,
  title,
  device,
}: {
  variant: string;
  title: string;
  device: string;
}) {
  const theme = useAppTheme();

  return (
    <Box flexDirection="row" alignItems="center" gap="sm">
      <Ionicons name="bicycle" size={16} color={theme.colors.workoutDone} />
      <Text variant="body-l-semibold" style={{ flex: 1 }}>
        {title}
      </Text>
      {variant === 'B' && <Badge device={device} />}
    </Box>
  );
}

function DeviceLine({ device }: { device: string }) {
  const theme = useAppTheme();

  return (
    <Box flexDirection="row" alignItems="center" gap="xs" marginTop="xs">
      <Ionicons
        name="watch-outline"
        size={14}
        color={theme.colors.textTertiary}
      />
      <Text variant="body-s-regular" color="textSecondary">
        {device}
      </Text>
    </Box>
  );
}

function Badge({ device }: { device: string }) {
  return (
    <Box
      paddingHorizontal="sm"
      paddingVertical="xs"
      borderRadius="lg"
      borderWidth={1}
      borderColor="borderDefault"
      flexShrink={1}
    >
      <Text variant="body-s-medium" color="textSecondary" numberOfLines={1}>
        {device}
      </Text>
    </Box>
  );
}

function SectionHeader({ text }: { text: string }) {
  return (
    <Text variant="body-s-medium" color="textSecondary">
      {text}
    </Text>
  );
}

export function GarminAttributionSwitcher() {
  const variant = useVariant();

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
