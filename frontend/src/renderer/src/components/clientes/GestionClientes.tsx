import { useState } from 'react';
import { Stack, Typography, Button, ButtonGroup, Paper } from '@mui/material';
import FormularioIngreso from './FormularioIngreso';

export default function GestionTaller() {
  // Estado para controlar qué vista mostrar ('ingreso' o 'busqueda')
  const [vistaActiva, setVistaActiva] = useState<'ingreso' | 'busqueda'>('ingreso');

  return (
    <Stack spacing={4} sx={{ width: '100%', alignItems: 'center', padding: 2 }}>
      
      <Typography variant="h4" color="primary" sx={{ fontWeight: 'bold' }}>
        Sistema de Gestión del Taller
      </Typography>

      {/* Botones de navegación interna */}
      <ButtonGroup variant="contained" aria-label="botones de navegacion taller">
        <Button 
          color={vistaActiva === 'ingreso' ? 'primary' : 'inherit'}
          onClick={() => setVistaActiva('ingreso')}
          sx={{ backgroundColor: vistaActiva === 'ingreso' ? undefined : '#f0f0f0', color: vistaActiva === 'ingreso' ? undefined : '#333' }}
        >
          Registrar Ingreso
        </Button>
        <Button 
          color={vistaActiva === 'busqueda' ? 'primary' : 'inherit'}
          onClick={() => setVistaActiva('busqueda')}
          sx={{ backgroundColor: vistaActiva === 'busqueda' ? undefined : '#f0f0f0', color: vistaActiva === 'busqueda' ? undefined : '#333' }}
        >
          Buscar Clientes / Motos
        </Button>
      </ButtonGroup>

      {/* Renderizado condicional según la opción seleccionada */}
      {vistaActiva === 'ingreso' ? (
        <FormularioIngreso />
      ) : (
        <Paper elevation={4} sx={{ padding: 4, width: '100%', maxWidth: 700, textAlign: 'center' }}>
          <Typography variant="h6" color="textSecondary" gutterBottom>
            Módulo de Búsqueda
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Aquí cargaremos próximamente el componente de búsqueda de órdenes y clientes.
          </Typography>
        </Paper>
      )}

    </Stack>
  );
}