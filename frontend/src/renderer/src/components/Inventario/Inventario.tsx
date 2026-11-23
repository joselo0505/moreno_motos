import { useCallback, useEffect, useState } from 'react';
import {
  Paper, Typography, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, TextField, MenuItem, Button, Alert, CircularProgress,
  Box, Grid, Divider,
} from '@mui/material';
import { apiFetch, ApiError } from '../../api/client';
import { soloNumeros } from '../../utils/validaciones';

interface Repuesto {
  id_repuesto: number;
  sku: string;
  nombre: string;
  stock_actual: number;
  stock_minimo: number;
}

interface Movimiento {
  id_movimiento: number;
  id_repuesto: number;
  tipo: string;
  cantidad: number;
  fecha: string;
  motivo: string | null;
  repuesto_nombre: string;
  usuario: string | null;
}

export default function Inventario() {
  const [repuestos, setRepuestos] = useState<Repuesto[]>([]);
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nota, setNota] = useState<string | null>(null);

  const [idRepuesto, setIdRepuesto] = useState('');
  const [tipo, setTipo] = useState('entrada');
  const [cantidad, setCantidad] = useState('');
  const [motivo, setMotivo] = useState('');
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const [rep, mov] = await Promise.all([
        apiFetch<Repuesto[]>('/api/repuestos'),
        apiFetch<{ success: boolean; data: Movimiento[] }>('/api/inventario/movimientos'),
      ]);
      setRepuestos(rep);
      setMovimientos(mov.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo cargar el inventario.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const registrarMovimiento = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNota(null);
    if (!idRepuesto || !cantidad) {
      setError('Selecciona un repuesto y una cantidad.');
      return;
    }
    setGuardando(true);
    try {
      await apiFetch('/api/inventario/movimientos', {
        method: 'POST',
        body: JSON.stringify({
          id_repuesto: Number(idRepuesto),
          tipo,
          cantidad: Number(cantidad),
          motivo: motivo || null,
        }),
      });
      setNota('Movimiento registrado correctamente.');
      setCantidad('');
      setMotivo('');
      await cargar();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo registrar el movimiento.');
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

    return (
    <Paper elevation={4} sx={{ padding: 4, width: '100%', maxWidth: 1000, margin: 'auto' }}>
      <Typography variant="h5" gutterBottom sx={{ fontWeight: 'bold', mb: 3, textAlign: 'center' }}>
        Inventario
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {nota && <Alert severity="success" sx={{ mb: 2 }}>{nota}</Alert>}

      <Typography variant="h6" sx={{ mb: 1 }}>Stock de repuestos</Typography>
      <TableContainer sx={{ mb: 4 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell><b>SKU</b></TableCell>
              <TableCell><b>Nombre</b></TableCell>
              <TableCell align="center"><b>Stock</b></TableCell>
              <TableCell align="center"><b>Mínimo</b></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {repuestos.map((r) => (
              <TableRow key={r.id_repuesto} hover>
                <TableCell>{r.sku}</TableCell>
                <TableCell>{r.nombre}</TableCell>
                <TableCell align="center">{r.stock_actual}</TableCell>
                <TableCell align="center">{r.stock_minimo}</TableCell>
              </TableRow>
            ))}
            {repuestos.length === 0 && (
              <TableRow><TableCell colSpan={4} align="center">No hay repuestos.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Divider sx={{ mb: 3 }} />

      <Typography variant="h6" sx={{ mb: 2 }}>Registrar movimiento</Typography>
      <form onSubmit={registrarMovimiento}>
        <Grid container spacing={2} sx={{ mb: 4 }}>
          <Grid size={{ xs: 12, sm: 3 }}>
            <TextField select label="Repuesto" fullWidth value={idRepuesto} onChange={(e) => setIdRepuesto(e.target.value)}>
              {repuestos.map((r) => (
                <MenuItem key={r.id_repuesto} value={r.id_repuesto}>{r.nombre}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 3 }}>
            <TextField select label="Tipo" fullWidth value={tipo} onChange={(e) => setTipo(e.target.value)}>
              <MenuItem value="entrada">Entrada</MenuItem>
              <MenuItem value="salida">Salida</MenuItem>
              <MenuItem value="ajuste">Ajuste</MenuItem>
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 3 }}>
            <TextField label="Cantidad" type="number" fullWidth value={cantidad} onChange={(e) => setCantidad(soloNumeros(e.target.value))} />
          </Grid>
          <Grid size={{ xs: 12, sm: 3 }}>
            <TextField label="Motivo" fullWidth value={motivo} onChange={(e) => setMotivo(e.target.value)} />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <Button type="submit" variant="contained" color="primary" disabled={guardando}>
              {guardando ? <CircularProgress size={22} color="inherit" /> : 'Registrar movimiento'}
            </Button>
          </Grid>
        </Grid>
      </form>

      <Divider sx={{ mb: 3 }} />

      <Typography variant="h6" sx={{ mb: 1 }}>Historial de movimientos</Typography>
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell><b>Fecha</b></TableCell>
              <TableCell><b>Repuesto</b></TableCell>
              <TableCell><b>Tipo</b></TableCell>
              <TableCell align="center"><b>Cantidad</b></TableCell>
              <TableCell><b>Motivo</b></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {movimientos.map((m) => (
              <TableRow key={m.id_movimiento} hover>
                <TableCell>{new Date(m.fecha).toLocaleString('es-CO')}</TableCell>
                <TableCell>{m.repuesto_nombre}</TableCell>
                <TableCell>{m.tipo}</TableCell>
                <TableCell align="center">{m.cantidad}</TableCell>
                <TableCell>{m.motivo || '—'}</TableCell>
              </TableRow>
            ))}
            {movimientos.length === 0 && (
              <TableRow><TableCell colSpan={5} align="center">No hay movimientos registrados.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
}
