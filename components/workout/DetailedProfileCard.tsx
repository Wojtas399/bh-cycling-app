import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import Box from '@/components/Box';
import LandscapeView, {
  ExpandToLandscapeButton,
  useLandscapeView,
} from '@/components/LandscapeView';
import ProfileWithTimeAxis from '@/components/workout/ProfileWithTimeAxis';
import ScrubReadout from '@/components/workout/ScrubReadout';
import TimeInZoneRows from '@/components/workout/TimeInZoneRows';
import type { ProfileCard } from '@/lib/profileCard';
import { profilePlot } from '@/lib/profilePlot';
import { profileReadout } from '@/lib/profileReadout';

export interface DetailedProfileCardProps {
  card: ProfileCard;
  title: string;
  plotTestID: string;
}

export default function DetailedProfileCard({
  card,
  title,
  plotTestID,
}: DetailedProfileCardProps) {
  const landscapeView = useLandscapeView();

  return (
    <Box gap="base">
      <Box gap="xs">
        <Box flexDirection="row" justifyContent="flex-end">
          <ExpandToLandscapeButton onPress={landscapeView.open} />
        </Box>
        <ScrubbableProfile card={card} plotTestID={plotTestID} />
      </Box>
      <TimeInZoneRows rows={card.timeInZone} />
      <LandscapeView
        isOpen={landscapeView.isOpen}
        onClose={landscapeView.close}
        title={title}
      >
        <ScrubbableProfile card={card} plotTestID={plotTestID} fillsHeight />
      </LandscapeView>
    </Box>
  );
}

function ScrubbableProfile({
  card,
  plotTestID,
  fillsHeight = false,
}: {
  card: ProfileCard;
  plotTestID: string;
  fillsHeight?: boolean;
}) {
  const { t } = useTranslation();
  const [width, setWidth] = useState(0);
  const [pointerSeconds, setPointerSeconds] = useState<number | null>(null);
  const { strips, accessibilityLabel } = profilePlot(card, t);
  const flexFillingHeight = fillsHeight ? 1 : undefined;

  return (
    <Box flex={flexFillingHeight} gap="base">
      <View
        style={{ flex: flexFillingHeight }}
        onLayout={({ nativeEvent: { layout } }) => setWidth(layout.width)}
      >
        {width > 0 && (
          <ProfileWithTimeAxis
            strips={strips}
            scale={card.scale}
            durationSeconds={card.durationSeconds}
            width={width}
            accessibilityLabel={accessibilityLabel}
            pointerShown={pointerSeconds !== null}
            onScrub={setPointerSeconds}
            fillsHeight={fillsHeight}
            testID={plotTestID}
          />
        )}
      </View>
      {pointerSeconds !== null && (
        <ScrubReadout
          readout={profileReadout(card, pointerSeconds)}
          onHidePointer={() => setPointerSeconds(null)}
          plotTestID={plotTestID}
        />
      )}
    </Box>
  );
}
