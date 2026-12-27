import { forwardRef, useState } from 'react';
import { TextInput, View } from 'react-native';
import type { TextInputProps } from 'react-native';
import Animated from 'react-native-reanimated';

import { FOCUS_TRANSITION_MS } from '@/constants/motion';
import { useAppTheme } from '@/constants/theme';

const NEARLY_SEE_THROUGH_FIELD_FILL = 'rgba(255, 255, 255, 0.03)';

type InputProps = TextInputProps & {
  rightElement?: React.ReactNode;
};

const Input = forwardRef<TextInput, InputProps>(
  ({ rightElement, onFocus, onBlur, ...props }, ref) => {
    const theme = useAppTheme();
    const [focused, setFocused] = useState(false);

    return (
      <Animated.View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: 48,
          borderWidth: 1,
          borderRadius: theme.borderRadii.lg,
          backgroundColor: NEARLY_SEE_THROUGH_FIELD_FILL,
          borderColor: focused ? theme.colors.accent : theme.colors.hairline,
          transitionProperty: 'borderColor',
          transitionDuration: FOCUS_TRANSITION_MS,
        }}
      >
        <TextInput
          ref={ref}
          placeholderTextColor={theme.colors.textTertiary}
          {...props}
          onFocus={event => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={event => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[
            {
              flex: 1,
              paddingHorizontal: theme.spacing.base,
              fontSize: 16,
              fontFamily: 'Inter-Regular',
              color: theme.colors.textPrimary,
            },
            props.style,
          ]}
        />
        {rightElement ? (
          <View style={{ paddingRight: theme.spacing.base }}>
            {rightElement}
          </View>
        ) : null}
      </Animated.View>
    );
  },
);

Input.displayName = 'Input';

export default Input;
