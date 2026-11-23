import { Stack, Box } from '@mui/material';
import ListaReparaciones from './ListaReparaciones';

export default function GestionTaller() {
  return (
    <Box sx={{ padding: 4 }}>
      <Stack spacing={4} sx={{ width: '100%', alignItems: 'center', padding: 2 }}>
        

        {/* Formulario de registro directo */}
        <ListaReparaciones />

      </Stack>
    </Box>
  );
}