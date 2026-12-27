import type { ComponentProps } from 'react';

import Text from '@/components/Text';
import { type AppTheme, useAppTheme } from '@/constants/theme';
import { useCappedFontScale } from '@/hooks/useCappedFontScale';

type CappedTextProps = Omit<
  ComponentProps<typeof Text>,
  'allowFontScaling' | 'maxFontSizeMultiplier' | 'variant'
> & {
  variant: Exclude<keyof AppTheme['textVariants'], 'defaults'>;
  largestFontScale: number;
};

export default function CappedText({
  variant,
  largestFontScale,
  style,
  ...props
}: CappedTextProps) {
  const { textVariants } = useAppTheme();
  const { fontSize, lineHeight } = textVariants[variant];
  const scale = useCappedFontScale(largestFontScale);

  return (
    <Text
      {...props}
      variant={variant}
      allowFontScaling={false}
      style={[
        { fontSize: fontSize * scale, lineHeight: lineHeight * scale },
        style,
      ]}
    />
  );
}
