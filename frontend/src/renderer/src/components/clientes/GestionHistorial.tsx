import { Stack,  Box } from '@mui/material';
import Historial from './Historial';

export default function GestionTaller() {
  return (
    <Box sx={{ padding: 4 }}>
      <Stack spacing={4} sx={{ width: '100%', alignItems: 'center', padding: 2 }}>

        <Historial />

      </Stack>
    </Box>
  );
}