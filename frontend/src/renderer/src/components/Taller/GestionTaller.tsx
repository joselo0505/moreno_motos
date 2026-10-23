import { Stack, Typography, Box } from '@mui/material';
import FormularioIngreso from './FormularioIngreso';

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
          Sistema de Gestión del Taller
        </Typography>

        {/* Formulario de registro directo */}
        <FormularioIngreso />

      </Stack>
    </Box>
  );
}