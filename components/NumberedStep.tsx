import Box from '@/components/Box';
import Text from '@/components/Text';

export default function NumberedStep({
  number,
  children,
}: {
  number: number;
  children: string;
}) {
  return (
    <Box flexDirection="row" gap="sm">
      <Text variant="body-l-semibold" color="textSecondary">
        {`${number}.`}
      </Text>
      <Text variant="body-l-regular" style={{ flex: 1 }}>
        {children}
      </Text>
    </Box>
  );
}
