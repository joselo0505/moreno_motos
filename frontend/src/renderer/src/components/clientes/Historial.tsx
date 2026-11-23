import { useState } from 'react';
import { 
  Paper, Typography, TextField, Button, Table, TableBody, 
  TableCell, TableContainer, TableHead, TableRow, Chip, 
  Dialog, DialogTitle, DialogContent, DialogActions, Box, Grid
} from '@mui/material';
import { apiFetch, ApiError } from '../../api/client';
import { Alert, CircularProgress } from '@mui/material';

export default function HistorialReparaciones() {
  const [busqueda, setBusqueda] = useState('');
  const [historial, setHistorial] = useState<any[]>([]);
  const [ordenSeleccionada, setOrdenSeleccionada] = useState<any>(null);
  const [openModal, setOpenModal] = useState(false);
  const [buscado, setBuscado] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const buscarHistorial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!busqueda.trim()) return;

    setCargando(true);
    setError(null);
    try {
      const resultado = await apiFetch<{ success: boolean; data: any[] }>(
        `/api/historial?busqueda=${encodeURIComponent(busqueda.trim())}`
      );
      setHistorial(resultado.data || []);
      setBuscado(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo buscar el historial.');
    } finally {
      setCargando(false);
    }
  };

  const verDetalles = (orden: any) => {
    setOrdenSeleccionada(orden);
    setOpenModal(true);
  };

  return (
    <Paper elevation={4} sx={{ padding: 4, width: '100%', maxWidth: 950, margin: 'auto' }}>
      <Typography variant="h5" gutterBottom sx={{ fontWeight: 'bold', mb: 3, textAlign: 'center' }}>
        Historial de Reparaciones (Por Cédula o Placa)
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {cargando && <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}><CircularProgress /></Box>}

      {/* Formulario de Búsqueda */}
      <form onSubmit={buscarHistorial} noValidate>
        <Grid container spacing={2} sx={{ mb: 4, alignItems: 'center' }}>
          <Grid size={{ xs: 12, sm: 9 }}>
            <TextField 
              fullWidth
              label="Ingrese número de Cédula o Placa de la moto"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              variant="outlined"
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 3 }}>
            <Button fullWidth type="submit" variant="contained" color="primary" size="large" sx={{ height: '56px' }}>
              Buscar Historial
            </Button>
          </Grid>
        </Grid>
      </form>

      {/* Tabla de Resultados */}
      {buscado && (
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell><b># Orden</b></TableCell>
                <TableCell><b>Fecha y Hora Ingreso</b></TableCell>
                <TableCell><b>Fecha y Hora de Entrega</b></TableCell>
                <TableCell><b>Placa</b></TableCell>
                <TableCell><b>Cliente</b></TableCell>
                <TableCell><b>Estado</b></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {historial.map((row) => (
                <TableRow 
                  key={row.id_reparacion} 
                  hover 
                  onClick={() => verDetalles(row)}
                  sx={{ cursor: 'pointer' }}
                >
                  <TableCell>#{row.id_reparacion}</TableCell>
                  <TableCell>
                    {new Date(row.fecha_ingreso).toLocaleString('es-CO', { 
                      dateStyle: 'short', 
                      timeStyle: 'medium' 
                    })}
                  </TableCell>
                  <TableCell>
                    
                    {row.fecha_entrega 
                      ? new Date(row.fecha_entrega).toLocaleString('es-CO') 
                      : 'Pendiente'}
                  </TableCell>
                  <TableCell><b>{row.placa}</b></TableCell>
                  <TableCell>{row.cliente_nombre} {row.cliente_apellido}</TableCell>
                  <TableCell>
                    <Chip 
                      label={row.estado} 
                      color={row.estado === 'Finalizado' ? 'success' : 'warning'} 
                      size="small" 
                    />
                  </TableCell>
                </TableRow>
              ))}
              {historial.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} align="center">
                    No se encontraron reparaciones registradas para esta cédula o placa.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* MODAL CON LOS DETALLES COMPLETOS */}
      <Dialog open={openModal} onClose={() => setOpenModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 'bold' }}>
          Detalles de la Orden #{ordenSeleccionada?.id_reparacion}
        </DialogTitle>
        <DialogContent dividers>
          {ordenSeleccionada && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              <Typography variant="body1"><b>Cliente:</b> {ordenSeleccionada.cliente_nombre} {ordenSeleccionada.cliente_apellido} (CC: {ordenSeleccionada.numero_documento})</Typography>
              <Typography variant="body1"><b>Motocicleta:</b> {ordenSeleccionada.marca} - Placa: <b>{ordenSeleccionada.placa}</b></Typography>
              <Typography variant="body1"><b>Técnico Asignado:</b> {ordenSeleccionada.tecnico_nombre ? `${ordenSeleccionada.tecnico_nombre} ${ordenSeleccionada.tecnico_apellido}` : 'No asignado'}</Typography>
              <Typography variant="body1"><b>Fecha de Ingreso:</b> {new Date(ordenSeleccionada.fecha_ingreso).toLocaleString('es-CO')}</Typography>
              <Typography variant="body1"><b>Fecha de Entrega:</b> {ordenSeleccionada.fecha_entrega ? new Date(ordenSeleccionada.fecha_entrega).toLocaleString('es-CO') : 'Pendiente'}</Typography>
              <Typography variant="body1"><b>Estado Actual:</b> {ordenSeleccionada.estado}</Typography>
              <Typography variant="body1"><b>Diagnóstico:</b> {ordenSeleccionada.diagnostico}</Typography>
              <Typography variant="body1"><b>Observaciones:</b> {ordenSeleccionada.observaciones || 'Ninguna'}</Typography>
              <Typography variant="h6" color="primary" sx={{ mt: 2 }}>
                <b>Total a Pagar:</b> ${Number(ordenSeleccionada.total_pagar || 0).toLocaleString()}
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenModal(false)} variant="contained" color="primary">
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}