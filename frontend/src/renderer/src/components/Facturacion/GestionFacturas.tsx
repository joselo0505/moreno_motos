import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Paper, Typography, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, TextField, MenuItem, Button, Alert, CircularProgress,
  Box, Chip, Dialog, DialogTitle, DialogContent, DialogActions, Grid, Divider,
} from '@mui/material';
import { apiFetch, ApiError } from '../../api/client';
import { soloDecimal } from '../../utils/validaciones';

interface Factura {
  id_factura: number;
  id_prefactura: number | null;
  numero_factura: string | null;
  cufe: string | null;
  estado_emision: string;
  estado_pago: string;
  valor_total: string | number;
  fecha_emision: string | null;
  numero_prefactura: string | null;
  cliente_nombre: string | null;
  cliente_apellido: string | null;
}

interface Pago {
  id_pago: number;
  id_factura: number;
  monto: string | number;
  metodo_pago: string | null;
  fecha_pago: string;
}

interface Prefactura {
  id_prefactura: number;
  numero_prefactura: string | null;
  total: string | number;
  estado: string;
  fecha_creacion: string;
  id_reparacion: number;
  cliente_nombre: string;
  cliente_apellido: string;
}

function colorEstadoEmision(estado: string): 'success' | 'warning' | 'error' {
  if (estado === 'Aceptada') return 'success';
  if (estado === 'Rechazada') return 'error';
  return 'warning'; // Pendiente o Error de envío
}

export default function GestionFacturas() {
  const [facturas, setFacturas] = useState<Factura[]>([]);
  const [pagos, setPagos] = useState<Pago[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filtroDocumento, setFiltroDocumento] = useState('');
  const [filtroEmision, setFiltroEmision] = useState('');
  const [filtroPago, setFiltroPago] = useState('');
  const [filtroDesde, setFiltroDesde] = useState('');
  const [filtroHasta, setFiltroHasta] = useState('');

  const [facturaDetalle, setFacturaDetalle] = useState<Factura | null>(null);
  const [monto, setMonto] = useState('');
  const [metodoPago, setMetodoPago] = useState('');
  const [errorPago, setErrorPago] = useState<string | null>(null);
  const [guardandoPago, setGuardandoPago] = useState(false);
  const [prefacturas, setPrefacturas] = useState<Prefactura[]>([]);
  const [nota, setNota] = useState<string | null>(null);
  const [emitirPrefacturaId, setEmitirPrefacturaId] = useState<number | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const [f, p, pf] = await Promise.all([
        apiFetch<{ success: boolean; data: Factura[] }>('/api/facturas'),
        apiFetch<{ success: boolean; data: Pago[] }>('/api/pagos'),
        apiFetch<{ success: boolean; data: Prefactura[] }>('/api/prefacturas'),
      ]);
      setFacturas(f.data);
      setPagos(p.data);
      setPrefacturas(pf.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo cargar la facturación.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const facturasFiltradas = useMemo(() => {
    return facturas.filter((f) => {
      if (filtroDocumento) {
        const doc = filtroDocumento.toLowerCase();
        const texto =
          `${f.numero_factura ?? ''} ${f.cliente_nombre ?? ''} ${f.cliente_apellido ?? ''} ${f.numero_prefactura ?? ''}`.toLowerCase();
        if (!texto.includes(doc)) return false;
      }
      if (filtroEmision && f.estado_emision !== filtroEmision) return false;
      if (filtroPago && f.estado_pago !== filtroPago) return false;
      if (filtroDesde) {
        if (!f.fecha_emision) return false;
        if (new Date(f.fecha_emision) < new Date(filtroDesde)) return false;
      }
      if (filtroHasta) {
        if (!f.fecha_emision) return false;
        const hasta = new Date(filtroHasta);
        hasta.setHours(23, 59, 59, 999);
        if (new Date(f.fecha_emision) > hasta) return false;
      }
      return true;
    });
  }, [facturas, filtroDocumento, filtroEmision, filtroPago, filtroDesde, filtroHasta]);

  const totalPagado = (idFactura: number) =>
    pagos.filter((p) => p.id_factura === idFactura).reduce((acc, p) => acc + Number(p.monto || 0), 0);

  const abrirDetalle = (f: Factura) => {
    setFacturaDetalle(f);
    setMonto('');
    setMetodoPago('');
    setErrorPago(null);
  };

  const registrarPago = async () => {
    if (!facturaDetalle) return;
    setErrorPago(null);
    if (!monto || Number(monto) <= 0) {
      setErrorPago('Ingresa un valor mayor que cero.');
      return;
    }
    setGuardandoPago(true);
    try {
      await apiFetch('/api/pagos', {
        method: 'POST',
        body: JSON.stringify({
          id_factura: facturaDetalle.id_factura,
          monto: Number(monto),
          metodo_pago: metodoPago || null,
        }),
      });
      setMonto('');
      setMetodoPago('');
      await cargar();
    } catch (err) {
      // El servidor decide si el pago supera el saldo (422). Mostramos su mensaje.
      setErrorPago(err instanceof ApiError ? err.message : 'No se pudo registrar el pago.');
    } finally {
      setGuardandoPago(false);
    }
  };

  const emitirFactura = async (idPrefactura: number) => {
    setError(null);
    setNota(null);
    setEmitirPrefacturaId(idPrefactura);
    try {
      const res = await apiFetch<{
        success: boolean;
        data: { factura: { numero_factura: string | null }; aliaddo_pendiente?: boolean };
      }>('/api/facturas', {
        method: 'POST',
        body: JSON.stringify({ id_prefactura: idPrefactura }),
      });
      if (res.data.aliaddo_pendiente) {
        setNota('Integración con Aliaddo pendiente de configuración');
      } else {
        setNota(`Factura ${res.data.factura.numero_factura} emitida correctamente.`);
      }
      await cargar();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo emitir la factura.');
    } finally {
      setEmitirPrefacturaId(null);
    }
  };

  const prefacturasPendientes = prefacturas.filter(
    (p) => !facturas.some((f) => f.id_prefactura === p.id_prefactura)
  );

  if (cargando) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  const pagadoDetalle = facturaDetalle ? totalPagado(facturaDetalle.id_factura) : 0;
  const saldoDetalle = facturaDetalle ? Number(facturaDetalle.valor_total || 0) - pagadoDetalle : 0;

    return (
    <Paper elevation={4} sx={{ padding: 4, width: '100%', maxWidth: 1100, margin: 'auto' }}>
      <Typography variant="h5" gutterBottom sx={{ fontWeight: 'bold', mb: 3, textAlign: 'center' }}>
        Facturación
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {nota && <Alert severity="info" sx={{ mb: 2 }}>{nota}</Alert>}

      <Typography variant="h6" sx={{ mb: 1 }}>Prefacturas pendientes de emitir</Typography>
      {prefacturasPendientes.length === 0 ? (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>No hay prefacturas pendientes.</Typography>
      ) : (
        <TableContainer sx={{ mb: 4 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell><b>#</b></TableCell>
                <TableCell><b>Número</b></TableCell>
                <TableCell><b>Orden</b></TableCell>
                <TableCell><b>Cliente</b></TableCell>
                <TableCell><b>Total</b></TableCell>
                <TableCell align="center"><b>Acción</b></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {prefacturasPendientes.map((p) => (
                <TableRow key={p.id_prefactura} hover>
                  <TableCell>#{p.id_prefactura}</TableCell>
                  <TableCell>{p.numero_prefactura || '—'}</TableCell>
                  <TableCell>#{p.id_reparacion}</TableCell>
                  <TableCell>{p.cliente_nombre} {p.cliente_apellido}</TableCell>
                  <TableCell>${Number(p.total || 0).toLocaleString()}</TableCell>
                  <TableCell align="center">
                    <Button
                      size="small"
                      variant="contained"
                      color="primary"
                      disabled={emitirPrefacturaId === p.id_prefactura}
                      onClick={() => emitirFactura(p.id_prefactura)}
                    >
                      {emitirPrefacturaId === p.id_prefactura ? <CircularProgress size={18} color="inherit" /> : 'Emitir factura'}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Divider sx={{ mb: 3 }} />

      <Typography variant="h6" sx={{ mb: 1 }}>Facturas</Typography>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <TextField label="Documento / cliente" fullWidth value={filtroDocumento} onChange={(e) => setFiltroDocumento(e.target.value)} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 2 }}>
          <TextField select label="Estado emisión" fullWidth value={filtroEmision} onChange={(e) => setFiltroEmision(e.target.value)}>
            <MenuItem value="">Todos</MenuItem>
            <MenuItem value="Pendiente">Pendiente</MenuItem>
            <MenuItem value="Aceptada">Aceptada</MenuItem>
            <MenuItem value="Rechazada">Rechazada</MenuItem>
          </TextField>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 2 }}>
          <TextField select label="Estado pago" fullWidth value={filtroPago} onChange={(e) => setFiltroPago(e.target.value)}>
            <MenuItem value="">Todos</MenuItem>
            <MenuItem value="pendiente">Pendiente</MenuItem>
            <MenuItem value="parcial">Parcial</MenuItem>
            <MenuItem value="pagado">Pagado</MenuItem>
          </TextField>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 2 }}>
          <TextField label="Desde" type="date" fullWidth slotProps={{ inputLabel: { shrink: true } }} value={filtroDesde} onChange={(e) => setFiltroDesde(e.target.value)} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <TextField label="Hasta" type="date" fullWidth slotProps={{ inputLabel: { shrink: true } }} value={filtroHasta} onChange={(e) => setFiltroHasta(e.target.value)} />
        </Grid>
      </Grid>

      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell><b>#</b></TableCell>
              <TableCell><b>Número</b></TableCell>
              <TableCell><b>Cliente</b></TableCell>
              <TableCell><b>Total</b></TableCell>
              <TableCell><b>Emisión</b></TableCell>
              <TableCell><b>Pago</b></TableCell>
              <TableCell align="center"><b>Acción</b></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {facturasFiltradas.map((f) => (
              <TableRow key={f.id_factura} hover>
                <TableCell>#{f.id_factura}</TableCell>
                <TableCell>{f.numero_factura || '—'}</TableCell>
                <TableCell>{f.cliente_nombre ? `${f.cliente_nombre} ${f.cliente_apellido ?? ''}` : '—'}</TableCell>
                <TableCell>${Number(f.valor_total || 0).toLocaleString()}</TableCell>
                <TableCell>
                  <Chip label={f.estado_emision} size="small" color={colorEstadoEmision(f.estado_emision)} />
                </TableCell>
                <TableCell>
                  <Chip label={f.estado_pago} size="small" color={f.estado_pago === 'pagado' ? 'success' : f.estado_pago === 'parcial' ? 'warning' : 'default'} />
                </TableCell>
                <TableCell align="center">
                  <Button size="small" variant="outlined" onClick={() => abrirDetalle(f)}>
                    Detalle / Pago
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {facturasFiltradas.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} align="center">No hay facturas que coincidan.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={!!facturaDetalle} onClose={() => setFacturaDetalle(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 'bold' }}>
          Factura {facturaDetalle?.numero_factura ?? ''}
        </DialogTitle>
        <DialogContent dividers>
          {facturaDetalle && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 6 }}>
                  <Typography variant="body2"><b>Total:</b> ${Number(facturaDetalle.valor_total || 0).toLocaleString()}</Typography>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <Typography variant="body2"><b>Pagado:</b> ${pagadoDetalle.toLocaleString()}</Typography>
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <Typography variant="body2" color="primary"><b>Saldo pendiente:</b> ${saldoDetalle.toLocaleString()}</Typography>
                </Grid>
              </Grid>

              <Divider />

              <Typography variant="subtitle2"><b>Registrar pago</b></Typography>
              {errorPago && <Alert severity="error">{errorPago}</Alert>}
              <Grid container spacing={2}>
                <Grid size={{ xs: 6 }}>
                  <TextField label="Valor" type="number" fullWidth value={monto} onChange={(e) => setMonto(soloDecimal(e.target.value))} />
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <TextField label="Medio de pago" fullWidth value={metodoPago} onChange={(e) => setMetodoPago(e.target.value)} placeholder="Efectivo, Tarjeta..." />
                </Grid>
              </Grid>

              <Divider />

              <Typography variant="subtitle2"><b>Pagos registrados</b></Typography>
              {pagos.filter((p) => p.id_factura === facturaDetalle.id_factura).length === 0 && (
                <Typography variant="body2" color="text.secondary">Sin pagos registrados.</Typography>
              )}
              {pagos.filter((p) => p.id_factura === facturaDetalle.id_factura).map((p) => (
                <Box key={p.id_pago} sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2">{p.metodo_pago || '—'}</Typography>
                  <Typography variant="body2">${Number(p.monto || 0).toLocaleString()}</Typography>
                </Box>
              ))}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setFacturaDetalle(null)} color="inherit">Cerrar</Button>
          <Button onClick={registrarPago} variant="contained" color="primary" disabled={guardandoPago}>
            {guardandoPago ? <CircularProgress size={22} color="inherit" /> : 'Registrar pago'}
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}
