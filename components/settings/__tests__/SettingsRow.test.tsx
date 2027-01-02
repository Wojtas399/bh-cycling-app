import SettingsRow from '../SettingsRow';
import theme from '@/constants/theme';
import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render, screen } from '@testing-library/react-native';

function renderRow(
  props: Partial<
    Omit<
      React.ComponentProps<typeof SettingsRow>,
      'icon' | 'iconColor' | 'appIcon'
    >
  >,
) {
  return render(
    <ThemeProvider theme={theme}>
      <SettingsRow
        icon="mail-outline"
        iconColor="accent"
        label="Label"
        {...props}
      />
    </ThemeProvider>,
  );
}

describe('SettingsRow', () => {
  it('is not a button and has no chevron without onPress', async () => {
    await renderRow({ value: 'Val' });

    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByTestId('settings-row-chevron')).toBeNull();
  });

  it('is a pressable button that calls onPress', async () => {
    const onPress = jest.fn();

    await renderRow({ onPress, trailing: 'chevron' });

    fireEvent.press(screen.getByRole('button'));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('settings-row-chevron')).toBeTruthy();
  });

  it('replaces the trailing content with a spinner while loading', async () => {
    await renderRow({
      onPress: jest.fn(),
      trailing: 'chevron',
      loading: true,
    });

    expect(screen.queryByTestId('settings-row-chevron')).toBeNull();
    expect(screen.getByTestId('settings-row-loading')).toBeTruthy();
  });
});
