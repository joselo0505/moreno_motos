import { Stack, Typography, Box } from '@mui/material';
import Historial from './Historial';

export default function GestionTaller() {
  return (
    <Box 
      sx={{ 
        height: '100vh', 
        overflowY: 'auto', 
        padding: 4 
      }}
    >
      <Stack spacing={4} sx={{ width: '100%', alignItems: 'center', padding: 2 }}>
        
        <Typography variant="h4" color="primary" sx={{ fontWeight: 'bold' }}>
        </Typography>

        {/* Formulario de registro directo */}
        <Historial />

      </Stack>
    </Box>
  );
}