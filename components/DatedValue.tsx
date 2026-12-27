import Box from '@/components/Box';
import Text from '@/components/Text';

export default function DatedValue({
  value,
  date,
}: {
  value: string;
  date: string;
}) {
  return (
    <Box
      flexDirection="row"
      flexWrap="wrap"
      alignItems="baseline"
      columnGap="sm"
    >
      <Text variant="h2" style={{ fontVariant: ['tabular-nums'] }}>
        {value}
      </Text>
      <Text variant="body-s-medium" color="textSecondary">
        {date}
      </Text>
    </Box>
  );
}
