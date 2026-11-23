import { useState, useEffect } from 'react';
import { 
  Paper, Typography, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Button, Dialog, DialogTitle, DialogContent, 
  DialogActions, TextField, Box, IconButton 
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { apiFetch, ApiError } from '../../api/client';
import { Alert, CircularProgress } from '@mui/material';

export default function GestionTecnicos() {
  const [tecnicos, setTecnicos] = useState<any[]>([]);
  
  // Estados para Edición
  const [openEdit, setOpenEdit] = useState(false);
  const [tecnicoEdit, setTecnicoEdit] = useState<any>(null);

  // Estados para Eliminación
  const [openDelete, setOpenDelete] = useState(false);
  const [tecnicoDelete, setTecnicoDelete] = useState<any>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Cargar técnicos al montar el componente
  useEffect(() => {
    cargarTecnicos();
  }, []);

  const cargarTecnicos = async () => {
    setCargando(true);
    setError(null);
    try {
      const result = await apiFetch<{ success: boolean; data: any[] }>('/api/tecnicos');
      setTecnicos(result.data || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudieron cargar los técnicos.');
    } finally {
      setCargando(false);
    }
  };

  // --- MANEJO DE EDICIÓN ---
  const handleOpenEdit = (tecnico: any) => {
    setTecnicoEdit({ ...tecnico }); // Copia para no mutar el original antes de guardar
    setOpenEdit(true);
  };

  const guardarEdicion = async () => {
    try {
      await apiFetch(`/api/tecnicos/${tecnicoEdit.id_tecnico}`, {
        method: 'PUT',
        body: JSON.stringify(tecnicoEdit)
      });
      setOpenEdit(false);
      cargarTecnicos(); // Recargar lista
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo actualizar el técnico.');
    }
  };

  // --- MANEJO DE ELIMINACIÓN ---
  const handleOpenDelete = (tecnico: any) => {
    setTecnicoDelete(tecnico);
    setOpenDelete(true);
  };

  const confirmarEliminacion = async () => {
    try {
      await apiFetch(`/api/tecnicos/${tecnicoDelete.id_tecnico}`, { method: 'DELETE' });
      setOpenDelete(false);
      cargarTecnicos(); // Recargar lista
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo eliminar el técnico.');
    }
  };

  return (
    <Paper elevation={4} sx={{ padding: 4, width: '100%', maxWidth: 950, margin: 'auto' }}>
      <Typography variant="h5" gutterBottom sx={{ fontWeight: 'bold', mb: 3, textAlign: 'center' }}>
        Gestión de Técnicos
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {cargando && <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}><CircularProgress /></Box>}

      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell><b>ID</b></TableCell>
              <TableCell><b>Nombre Completo</b></TableCell>
              <TableCell><b>Teléfono</b></TableCell>
              <TableCell align="center"><b>Acciones</b></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {tecnicos.map((row) => (
              <TableRow key={row.id_tecnico} hover>
                <TableCell>{row.id_tecnico}</TableCell>
                <TableCell>{row.nombre} {row.apellido}</TableCell>
                <TableCell>{row.telefono || 'N/A'}</TableCell>
                <TableCell align="center">
                  <IconButton color="primary" onClick={() => handleOpenEdit(row)}>
                    <EditIcon />
                  </IconButton>
                  <IconButton color="error" onClick={() => handleOpenDelete(row)}>
                    <DeleteIcon />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
            {tecnicos.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} align="center">No hay técnicos registrados.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* MODAL DE EDICIÓN */}
      <Dialog open={openEdit} onClose={() => setOpenEdit(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Editar Técnico</DialogTitle>
        <DialogContent dividers>
          {tecnicoEdit && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
              <TextField 
                label="Nombre" 
                fullWidth 
                value={tecnicoEdit.nombre || ''} 
                onChange={(e) => setTecnicoEdit({ ...tecnicoEdit, nombre: e.target.value })}
              />
              <TextField 
                label="Apellido" 
                fullWidth 
                value={tecnicoEdit.apellido || ''} 
                onChange={(e) => setTecnicoEdit({ ...tecnicoEdit, apellido: e.target.value })}
              />
              <TextField 
                label="Teléfono" 
                fullWidth 
                value={tecnicoEdit.telefono || ''} 
                onChange={(e) => setTecnicoEdit({ ...tecnicoEdit, telefono: e.target.value })}
              />
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenEdit(false)}>Cancelar</Button>
          <Button onClick={guardarEdicion} variant="contained" color="primary">Guardar Cambios</Button>
        </DialogActions>
      </Dialog>

      {/* MODAL DE ELIMINACIÓN */}
      <Dialog open={openDelete} onClose={() => setOpenDelete(false)}>
        <DialogTitle>Confirmar Eliminación</DialogTitle>
        <DialogContent>
          <Typography>
            ¿Estás seguro de que deseas eliminar al técnico <b>{tecnicoDelete?.nombre} {tecnicoDelete?.apellido}</b>? 
            Esta acción no se puede deshacer.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDelete(false)}>Cancelar</Button>
          <Button onClick={confirmarEliminacion} variant="contained" color="error">Eliminar</Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}