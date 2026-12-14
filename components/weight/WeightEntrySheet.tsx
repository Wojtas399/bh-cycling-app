import { useTranslation } from 'react-i18next';
import { ActivityIndicator } from 'react-native';

import BottomSheet from '@/components/BottomSheet';
import Box from '@/components/Box';
import Button from '@/components/Button';
import FormTextField from '@/components/FormTextField';
import GlassIconButton from '@/components/GlassIconButton';
import Text from '@/components/Text';
import { useAppTheme } from '@/constants/theme';
import type { WeightEntry } from '@/hooks/weight/useWeightEntry';
import { Ionicons } from '@expo/vector-icons';

const DAY_BUTTON_SIZE = 40;
const DELETE_ICON_SIZE = 20;

export default function WeightEntrySheet({ entry }: { entry: WeightEntry }) {
  const { t } = useTranslation(undefined, { keyPrefix: 'weight.entry' });

  return (
    <BottomSheet
      visible={entry.visible}
      onClose={entry.close}
      onDismissed={entry.onDismissed}
      title={t('title')}
    >
      <SheetContent entry={entry} />
    </BottomSheet>
  );
}

function SheetContent({ entry }: { entry: WeightEntry }) {
  const { t } = useTranslation();

  switch (entry.access) {
    case 'granted':
      return <WeightEntryForm entry={entry} />;
    case 'needsWriteAccess':
      return (
        <AccessRequest
          entry={entry}
          message={t('weight.entry.writeAccess.message')}
          action={t('weight.entry.writeAccess.action')}
        />
      );
    case 'needsReconnect':
      return (
        <AccessRequest
          entry={entry}
          message={t('intervals.reconnectBanner.message')}
          action={t('intervals.reconnectBanner.action')}
        />
      );
  }
}

function WeightEntryForm({ entry }: { entry: WeightEntry }) {
  const { t } = useTranslation(undefined, { keyPrefix: 'weight.entry' });
  const theme = useAppTheme();

  return (
    <Box gap="base" paddingBottom="lg">
      <DayPicker entry={entry} />
      <FormTextField
        form={entry.form}
        name="weight"
        label={t('weightLabel')}
        placeholder={entry.placeholder ?? ''}
        keyboardType="decimal-pad"
      />
      {entry.replaces ? (
        <Text variant="body-s-regular" color="warning">
          {entry.replaces}
        </Text>
      ) : null}
      {entry.formError ? (
        <Text variant="body-s-regular" color="danger">
          {entry.formError}
        </Text>
      ) : null}
      <Button
        variant="primary"
        placement="content"
        disabled={!entry.canSave}
        onPress={() => void entry.submit()}
      >
        {entry.saving ? (
          <ActivityIndicator color={theme.colors.textInverse} />
        ) : (
          <Text variant="body-l-semibold" color="textInverse">
            {t('save')}
          </Text>
        )}
      </Button>
      {entry.canDelete ? (
        <Button
          variant="secondary"
          placement="content"
          disabled={entry.busy}
          onPress={entry.confirmDelete}
        >
          {entry.deleting ? (
            <ActivityIndicator color={theme.colors.textPrimary} />
          ) : (
            <>
              <Ionicons
                name="trash-outline"
                size={DELETE_ICON_SIZE}
                color={theme.colors.danger}
              />
              <Text variant="body-l-semibold">{t('delete')}</Text>
            </>
          )}
        </Button>
      ) : null}
    </Box>
  );
}

function DayPicker({ entry }: { entry: WeightEntry }) {
  const { t } = useTranslation(undefined, { keyPrefix: 'weight.entry' });

  return (
    <Box gap="xs">
      <Text variant="body-s-medium">{t('dayLabel')}</Text>
      <Box
        flexDirection="row"
        alignItems="center"
        justifyContent="space-between"
      >
        <GlassIconButton
          icon="chevron-back"
          label={t('earlierDay')}
          size={DAY_BUTTON_SIZE}
          placement="content"
          disabled={!entry.canPickEarlierDay}
          onPress={entry.pickEarlierDay}
        />
        <Text variant="body-l-semibold">{entry.dayLabel}</Text>
        <GlassIconButton
          icon="chevron-forward"
          label={t('laterDay')}
          size={DAY_BUTTON_SIZE}
          placement="content"
          disabled={!entry.canPickLaterDay}
          onPress={entry.pickLaterDay}
        />
      </Box>
    </Box>
  );
}

function AccessRequest({
  entry,
  message,
  action,
}: {
  entry: WeightEntry;
  message: string;
  action: string;
}) {
  return (
    <Box gap="base" paddingBottom="lg">
      <Text variant="body-s-regular" color="textSecondary">
        {message}
      </Text>
      <Button
        variant="primary"
        placement="content"
        disabled={entry.authorizing}
        onPress={entry.authorizeAgain}
      >
        <Text variant="body-l-semibold" color="textInverse">
          {action}
        </Text>
      </Button>
    </Box>
  );
}
