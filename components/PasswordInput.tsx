import { forwardRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TextInput } from 'react-native';

import Input from '@/components/Input';
import Tappable from '@/components/Tappable';
import { useAppTheme } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';

type PasswordInputProps = Omit<
  React.ComponentProps<typeof Input>,
  'secureTextEntry' | 'rightElement'
>;

const PasswordInput = forwardRef<TextInput, PasswordInputProps>(
  (props, ref) => {
    const { t } = useTranslation();
    const theme = useAppTheme();
    const [visible, setVisible] = useState(false);

    return (
      <Input
        ref={ref}
        {...props}
        secureTextEntry={!visible}
        rightElement={
          <Tappable
            accessibilityRole="button"
            accessibilityLabel={
              visible ? t('common.hidePassword') : t('common.showPassword')
            }
            onPress={() => setVisible(v => !v)}
            hitSlop={12}
          >
            <Ionicons
              name={visible ? 'eye-off' : 'eye'}
              size={20}
              color={theme.colors.textTertiary}
            />
          </Tappable>
        }
      />
    );
  },
);

PasswordInput.displayName = 'PasswordInput';

export default PasswordInput;
