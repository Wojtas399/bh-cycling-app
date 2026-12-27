import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import Box from '@/components/Box';
import LandscapeView, {
  ExpandToLandscapeButton,
} from '@/components/LandscapeView';
import ProfileWithTimeAxis, {
  flexFillingHeight,
  profilePlotHeight,
} from '@/components/workout/ProfileWithTimeAxis';
import ScrubReadout from '@/components/workout/ScrubReadout';
import TimeInZoneRows from '@/components/workout/TimeInZoneRows';
import { useLandscapeView } from '@/hooks/useLandscapeView';
import type { ProfileCard } from '@/lib/profileCard';
import { profilePlot } from '@/lib/profilePlot';
import { profileReadout } from '@/lib/profileReadout';

export interface DetailedProfileCardProps {
  card: ProfileCard;
  title: string;
  plotTestID: string;
  header?: ReactNode;
}

export default function DetailedProfileCard({
  card,
  title,
  plotTestID,
  header,
}: DetailedProfileCardProps) {
  const landscapeView = useLandscapeView();
  const expand = <ExpandToLandscapeButton onPress={landscapeView.open} />;

  return (
    <Box gap="base">
      <Box gap="xs">
        {header ? (
          <Box>
            {header}
            <Box position="absolute" top={0} right={0}>
              {expand}
            </Box>
          </Box>
        ) : (
          <Box flexDirection="row" justifyContent="flex-end">
            {expand}
          </Box>
        )}
        <ScrubbableProfile card={card} plotTestID={plotTestID} />
      </Box>
      <TimeInZoneRows rows={card.timeInZone} />
      <LandscapeView landscapeView={landscapeView} title={title}>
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
  const flex = flexFillingHeight(fillsHeight);

  return (
    <Box flex={flex} gap="base">
      <View
        style={
          fillsHeight
            ? { flex }
            : { minHeight: profilePlotHeight(strips.length) }
        }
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
