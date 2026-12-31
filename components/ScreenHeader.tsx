import type { ReactElement, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { type LayoutChangeEvent } from 'react-native';

import Box from '@/components/Box';
import CappedText from '@/components/CappedText';
import GlassHeader from '@/components/GlassHeader';
import Tappable from '@/components/Tappable';
import { DISABLED_OPACITY } from '@/constants/surfaces';
import { useAppTheme } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export interface ScreenHeaderAction {
  icon: IconName;
  label: string;
  onPress: () => void;
  iconSize?: number;
}

interface ScreenHeaderProps {
  title: string;
  titleIcon?: ReactElement;
  backDisabled?: boolean;
  actions?: ScreenHeaderAction[];
  onLayout: (event: LayoutChangeEvent) => void;
  children?: ReactNode;
}

const SIDE_SLOT_WIDTH = 44;
const ICON_SIZE = 26;

export const LARGEST_FONT_SCALE_FITTING_HEADER_TITLE = 1.35;

export default function ScreenHeader({
  title,
  titleIcon,
  backDisabled,
  actions = [],
  onLayout,
  children,
}: ScreenHeaderProps) {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const router = useRouter();
  const sideWidth = SIDE_SLOT_WIDTH * Math.max(1, actions.length);

  return (
    <GlassHeader onLayout={onLayout}>
      <Box
        flexDirection="row"
        alignItems="center"
        paddingHorizontal="sm"
        paddingTop="sm"
        paddingBottom="sm"
      >
        <Box style={{ width: sideWidth }}>
          <Tappable
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            accessibilityState={{ disabled: backDisabled }}
            disabled={backDisabled}
            onPress={() => router.back()}
            hitSlop={8}
            style={{
              width: SIDE_SLOT_WIDTH,
              height: SIDE_SLOT_WIDTH,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons
              name="chevron-back"
              size={ICON_SIZE}
              color={theme.colors.textPrimary}
              style={{ opacity: backDisabled ? DISABLED_OPACITY : 1 }}
            />
          </Tappable>
        </Box>

        <Box
          flex={1}
          flexDirection="row"
          alignItems="center"
          justifyContent="center"
          gap="sm"
        >
          {titleIcon}
          <CappedText
            variant="h3"
            numberOfLines={titleIcon ? 2 : 1}
            flexShrink={1}
            largestFontScale={LARGEST_FONT_SCALE_FITTING_HEADER_TITLE}
          >
            {title}
          </CappedText>
        </Box>

        <Box
          flexDirection="row"
          justifyContent="flex-end"
          style={{ width: sideWidth }}
        >
          {actions.map(action => (
            <Tappable
              key={action.label}
              accessibilityRole="button"
              accessibilityLabel={action.label}
              onPress={action.onPress}
              hitSlop={8}
              style={{
                width: SIDE_SLOT_WIDTH,
                height: SIDE_SLOT_WIDTH,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons
                name={action.icon}
                size={action.iconSize ?? ICON_SIZE}
                color={theme.colors.textPrimary}
              />
            </Tappable>
          ))}
        </Box>
      </Box>
      {children}
    </GlassHeader>
  );
}
