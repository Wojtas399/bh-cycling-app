import { Image } from 'react-native';

import Box from '@/components/Box';
import { useGarminConnectAppIcon } from '@/hooks/useGarminConnectAppIcon';

const SIZE = 28;

export default function GarminConnectAppIcon() {
  const uri = useGarminConnectAppIcon();

  return (
    <Box width={SIZE} height={SIZE}>
      {uri ? (
        <Image source={{ uri }} style={{ width: SIZE, height: SIZE }} />
      ) : null}
    </Box>
  );
}
