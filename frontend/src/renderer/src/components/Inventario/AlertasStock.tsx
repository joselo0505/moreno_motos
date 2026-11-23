import { useCallback, useEffect, useState } from 'react';
import {
  Paper, Typography, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Alert, CircularProgress, Box, Chip,
} from '@mui/material';
import { apiFetch, ApiError } from '../../api/client';

interface Alerta {
  id_repuesto: number;
  sku: string;
  nombre: string;
  stock_actual: number;
  stock_minimo: number;
  diferencia: number;
}

export default function AlertasStock() {
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const res = await apiFetch<{ success: boolean; data: Alerta[] }>('/api/inventario/alertas');
      setAlertas(res.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudieron cargar las alertas.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  if (cargando) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Paper elevation={4} sx={{ padding: 4, width: '100%', maxWidth: 900, margin: 'auto' }}>
      <Typography variant="h5" gutterBottom sx={{ fontWeight: 'bold', mb: 3, textAlign: 'center' }}>
        Alertas de stock
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Box sx={{ mb: 2 }}>
        <Chip label={`${alertas.length} repuesto(s) por debajo del mínimo`} color="warning" />
      </Box>

      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell><b>SKU</b></TableCell>
              <TableCell><b>Nombre</b></TableCell>
              <TableCell align="center"><b>Stock</b></TableCell>
              <TableCell align="center"><b>Mínimo</b></TableCell>
              <TableCell align="center"><b>Diferencia</b></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {alertas.map((a) => (
              <TableRow key={a.id_repuesto} hover>
                <TableCell>{a.sku}</TableCell>
                <TableCell>{a.nombre}</TableCell>
                <TableCell align="center">{a.stock_actual}</TableCell>
                <TableCell align="center">{a.stock_minimo}</TableCell>
                <TableCell align="center">{a.diferencia}</TableCell>
              </TableRow>
            ))}
            {alertas.length === 0 && (
              <TableRow><TableCell colSpan={5} align="center">Sin alertas de stock.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
}
