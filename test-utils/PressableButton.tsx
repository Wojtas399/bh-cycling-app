import { Pressable, type PressableProps } from 'react-native';

export default function PressableButton(props: PressableProps) {
  return <Pressable accessibilityRole="button" {...props} />;
}
