import { useState } from 'react';
import { Stack, Typography, Box, Button } from '@mui/material';
import IngresoTecnicos from './IngresoTecnicos';
import Tecnicos_activos from './Tecnicos_activos';

export default function GestionTecnicos() {
  // Estado para controlar qué vista mostrar: 'ingreso' o 'lista'
  const [vistaActiva, setVistaActiva] = useState<'ingreso' | 'lista'>('ingreso');

  return (
    <Box sx={{ padding: 4 }}>
      <Stack spacing={4} sx={{ width: '100%', alignItems: 'center', padding: 2 }}>
        
        <Typography variant="h4" color="primary" sx={{ fontWeight: 'bold' }}>
          Gestión de Técnicos
        </Typography>

        {/* Botones para alternar vistas */}
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button 
            variant={vistaActiva === 'ingreso' ? 'contained' : 'outlined'} 
            color="primary"
            onClick={() => setVistaActiva('ingreso')}
          >
            Agregar Técnico
          </Button>
          <Button 
            variant={vistaActiva === 'lista' ? 'contained' : 'outlined'} 
            color="primary"
            onClick={() => setVistaActiva('lista')}
          >
            Ver Técnicos Activos
          </Button>
        </Box>

        {/* Renderizado condicional según el botón presionado */}
        {vistaActiva === 'ingreso' ? (
          <IngresoTecnicos />
        ) : (
          <Tecnicos_activos />
        )}

      </Stack>
    </Box>
  );
}