import { useEffect, useState } from 'react';
import { 
  Paper, Typography, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Chip, Button, Dialog, DialogTitle, 
  DialogContent, DialogActions, FormControl, InputLabel, 
  Select, MenuItem, TextField, Autocomplete, Box, Divider 
} from '@mui/material';
import { apiFetch, ApiError } from '../../api/client';
import { Alert, CircularProgress } from '@mui/material';

export default function ReparacionesActivas() {
  const [reparaciones, setReparaciones] = useState<any[]>([]);
  const [ordenSeleccionada, setOrdenSeleccionada] = useState<any>(null);
  const [openModal, setOpenModal] = useState(false);

  // Catálogos cargados desde PostgreSQL
  const [tecnicos, setTecnicos] = useState<any[]>([]);
  const [actividades, setActividades] = useState<any[]>([]);
  const [repuestos, setRepuestos] = useState<any[]>([]);

  // Estados del formulario en el modal (ahora guardan los objetos completos para Autocomplete)
  const [idTecnico, setIdTecnico] = useState('');
  const [actividadesSeleccionadas, setActividadesSeleccionadas] = useState<any[]>([]);
  const [repuestosSeleccionados, setRepuestosSeleccionados] = useState<any[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nota, setNota] = useState<string | null>(null);

  useEffect(() => {
    cargarReparaciones();
    
    apiFetch<{ success: boolean; data: any[] }>('/api/tecnicos')
      .then((data) => setTecnicos(data.data || []))
      .catch(() => setError('No se pudieron cargar los técnicos.'));

    apiFetch<any[]>('/api/actividades')
      .then((data) => setActividades(data || []))
      .catch(() => setError('No se pudieron cargar las actividades.'));

    apiFetch<any[]>('/api/repuestos')
      .then((data) => setRepuestos(data || []))
      .catch(() => setError('No se pudieron cargar los repuestos.'));
  
  }, []);

  const cargarReparaciones = async () => {
    setCargando(true);
    setError(null);
    try {
      const data = await apiFetch<{ success: boolean; data: any[] }>('/api/reparaciones');
      setReparaciones(data.data || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudieron cargar las reparaciones.');
    } finally {
      setCargando(false);
    }
  };

  const abrirDetalle = (orden: any) => {
    setOrdenSeleccionada(orden);
    setIdTecnico('');
    setActividadesSeleccionadas([]);
    setRepuestosSeleccionados([]);
    setOpenModal(true);
  };

  // Cálculo en vivo para mostrar en el modal antes de guardar
  const totalManoObra = actividadesSeleccionadas.reduce((acc, act) => acc + Number(act.precio_base || 0), 0);
  const totalRepuestos = repuestosSeleccionados.reduce((acc, rep) => acc + Number(rep.precio_venta || 0), 0);
  const totalEstimado = totalManoObra + totalRepuestos;

  const guardarDetallesOrden = async () => {
    if (!idTecnico) {
      setError('Por favor asigna un técnico a la orden.');
      return;
    }

    setNota(null);
    try {
      const resultado = await apiFetch<{ success: boolean; totalPagar: number }>(
        `/api/reparaciones/${ordenSeleccionada.id_reparacion}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            id_tecnico: Number(idTecnico),
            // Extraemos solo los IDs que espera tu backend
            actividades_ids: actividadesSeleccionadas.map(a => a.id_actividad),
            repuestos_seleccionados: repuestosSeleccionados.map(r => ({
              id_repuesto: r.id_repuesto,
              cantidad: 1
            })),
          }),
        }
      );
      setNota(`¡Orden #${ordenSeleccionada.id_reparacion} actualizada! Total: $${resultado.totalPagar}`);
      setOpenModal(false);
      cargarReparaciones();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo actualizar la orden.');
    }
  };

  const crearPrefactura = async () => {
    if (!ordenSeleccionada) return;
    setError(null);
    setNota(null);
    try {
      await apiFetch('/api/prefacturas', {
        method: 'POST',
        body: JSON.stringify({ id_reparacion: ordenSeleccionada.id_reparacion }),
      });
      setNota('Prefactura creada correctamente.');
    } catch (err) {
      if (err instanceof ApiError && (err.status === 400 || err.status === 409)) {
        setNota('La reparación ya tiene prefactura');
      } else {
        setError(err instanceof ApiError ? err.message : 'No se pudo crear la prefactura.');
      }
    }
  };

  return (
    <Paper elevation={4} sx={{ padding: 4, width: '100%', maxWidth: 950, margin: 'auto' }}>
      <Typography variant="h5" gutterBottom sx={{ fontWeight: 'bold', mb: 3, textAlign: 'center' }}>
        Reparaciones Activas (Selecciona una para gestionar)
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {nota && <Alert severity="info" sx={{ mb: 2 }}>{nota}</Alert>}
      {cargando && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
          <CircularProgress />
        </Box>
      )}
      
      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell><b># Orden</b></TableCell>
              <TableCell><b>Placa</b></TableCell>
              <TableCell><b>Cliente</b></TableCell>
              <TableCell><b>Diagnóstico</b></TableCell>
              <TableCell><b>Estado</b></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {reparaciones.map((row) => (
              <TableRow 
                key={row.id_reparacion} 
                hover 
                onClick={() => abrirDetalle(row)} 
                sx={{ cursor: 'pointer' }}
              >
                <TableCell>#{row.id_reparacion}</TableCell>
                <TableCell><b>{row.placa}</b></TableCell>
                <TableCell>{row.cliente_nombre} {row.cliente_apellido}</TableCell>
                <TableCell>{row.diagnostico}</TableCell>
                <TableCell><Chip label={row.estado} color="warning" size="small" /></TableCell>
              </TableRow>
            ))}
            {reparaciones.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} align="center">No hay reparaciones activas en este momento.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* MODAL CON AUTOCOMPLETE MULTIPLE */}
      <Dialog open={openModal} onClose={() => setOpenModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 'bold' }}>
          Gestionar Orden #{ordenSeleccionada?.id_reparacion}
        </DialogTitle>
        
        <DialogContent dividers>
          {ordenSeleccionada && (
            <Box sx={{ mb: 3, p: 2, bgcolor: '#f5f5f5', borderRadius: 1 }}>
              <Typography variant="body2">
                <b>Cliente:</b> {ordenSeleccionada.cliente_nombre} {ordenSeleccionada.cliente_apellido}
              </Typography>
              <Typography variant="body2">
                <b>Moto Placa:</b> {ordenSeleccionada.placa}
              </Typography>
              <Typography variant="body2">
                <b>Diagnóstico inicial:</b> {ordenSeleccionada.diagnostico}
              </Typography>
            </Box>
          )}

          {/* 1. Seleccionar Técnico */}
          <FormControl fullWidth sx={{ mb: 3 }}>
            <InputLabel>Asignar Técnico Responsable</InputLabel>
            <Select 
              value={idTecnico} 
              label="Asignar Técnico Responsable" 
              onChange={(e) => setIdTecnico(e.target.value)}
            >
              {tecnicos.map((tec: any) => (
                <MenuItem key={tec.id_tecnico} value={tec.id_tecnico}>
                  {tec.nombre} {tec.apellido} ({tec.especialidad || 'General'})
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {/* 2. Autocomplete Múltiple para Actividades (Mano de Obra) */}
          <Autocomplete
            multiple
            id="autocomplete-actividades"
            options={actividades}
            getOptionLabel={(option) => `${option.nombre_actividad} ($${Number(option.precio_base).toLocaleString()})`}
            isOptionEqualToValue={(option, value) => option.id_actividad === value.id_actividad}
            filterSelectedOptions
            value={actividadesSeleccionadas}
            onChange={(_, newValue) => setActividadesSeleccionadas(newValue)}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Actividades / Mano de Obra"
                placeholder="Buscar o seleccionar servicio..."
              />
            )}
            sx={{ mb: 3 }}
          />

          {/* 3. Autocomplete Múltiple para Repuestos */}
          <Autocomplete
            multiple
            id="autocomplete-repuestos"
            options={repuestos}
            getOptionLabel={(option) => `${option.nombre} - $${Number(option.precio_venta).toLocaleString()} (Stock: ${option.stock_actual})`}
            isOptionEqualToValue={(option, value) => option.id_repuesto === value.id_repuesto}
            filterSelectedOptions
            value={repuestosSeleccionados}
            onChange={(_, newValue) => setRepuestosSeleccionados(newValue)}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Repuestos Utilizados"
                placeholder="Buscar o seleccionar repuesto..."
              />
            )}
            sx={{ mb: 3 }}
          />

          <Divider sx={{ my: 2 }} />

          {/* Resumen de Costos en Tiempo Real */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
            <Typography variant="body2">Subtotal Mano de Obra:</Typography>
            <Typography variant="body2"><b>${totalManoObra.toLocaleString()}</b></Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
            <Typography variant="body2">Subtotal Repuestos:</Typography>
            <Typography variant="body2"><b>${totalRepuestos.toLocaleString()}</b></Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
            <Typography variant="subtitle1" color="primary"><b>Total a Pagar:</b></Typography>
            <Typography variant="subtitle1" color="primary"><b>${totalEstimado.toLocaleString()}</b></Typography>
          </Box>

        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={crearPrefactura} color="secondary">
            Crear prefactura
          </Button>
          <Button onClick={() => setOpenModal(false)} color="inherit">
            Cancelar
          </Button>
          <Button onClick={guardarDetallesOrden} variant="contained" color="primary">
            Guardar y Calcular en BD
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}