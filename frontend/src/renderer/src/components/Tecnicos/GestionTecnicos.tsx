import { Stack, Typography, Box } from '@mui/material';
import IngresoTecnicos from './IngresoTecnicos';

export default function GestionTecnicos() {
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
          ingreso y gestion de Técnicos
        </Typography>

        {/* Formulario de registro directo */}
        <IngresoTecnicos/>

      </Stack>
    </Box>
  );
}