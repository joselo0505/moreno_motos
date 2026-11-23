import { useCallback, useEffect, useState } from 'react';
import {
  Paper, Typography, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, TextField, MenuItem, Button, Alert, CircularProgress,
  Box, Grid, Chip, Divider, Dialog, DialogTitle, DialogContent, DialogActions,
  IconButton,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { apiFetch, ApiError } from '../../api/client';
import { soloAlfanumericoSinEspacios, soloLetras } from '../../utils/validaciones';

interface Usuario {
  id_usuario: number;
  usuario: string;
  nombre: string;
  rol: string;
  estado: boolean;
  fecha_creacion: string;
}

const ROLES = ['Tecnico de taller', 'Supervisor', 'Administrador', 'Cajero'];

export default function Usuarios() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nota, setNota] = useState<string | null>(null);

  const [usuario, setUsuario] = useState('');
  const [nombre, setNombre] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState(ROLES[0]);
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [editUsuario, setEditUsuario] = useState<Usuario | null>(null);
  const [editNombre, setEditNombre] = useState('');
  const [editRol, setEditRol] = useState(ROLES[0]);
  const [editPassword, setEditPassword] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [editGuardando, setEditGuardando] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteUsuario, setDeleteUsuario] = useState<Usuario | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const res = await apiFetch<{ success: boolean; data: Usuario[] }>('/api/usuarios');
      setUsuarios(res.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudieron cargar los usuarios.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const crearUsuario = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorForm(null);
    setNota(null);
    if (password.length < 8) {
      setErrorForm('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    setGuardando(true);
    try {
      await apiFetch('/api/usuarios', {
        method: 'POST',
        body: JSON.stringify({ usuario: usuario.trim(), nombre: nombre.trim(), password, rol }),
      });
      setNota('Usuario creado correctamente.');
      setUsuario('');
      setNombre('');
      setPassword('');
      await cargar();
    } catch (err) {
      setErrorForm(err instanceof ApiError ? err.message : 'No se pudo crear el usuario.');
    } finally {
      setGuardando(false);
    }
  };

  const abrirEditar = (u: Usuario) => {
    setEditUsuario(u);
    setEditNombre(u.nombre);
    setEditRol(u.rol);
    setEditPassword('');
    setEditError(null);
    setEditOpen(true);
  };

  const guardarEdicion = async () => {
    if (!editUsuario) return;
    setEditError(null);
    if (editPassword && editPassword.length < 8) {
      setEditError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    setEditGuardando(true);
    try {
      const body: Record<string, unknown> = { nombre: editNombre.trim(), rol: editRol };
      if (editPassword) body.password = editPassword;
      await apiFetch(`/api/usuarios/${editUsuario.id_usuario}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      });
      setEditOpen(false);
      setNota('Usuario actualizado correctamente.');
      await cargar();
    } catch (err) {
      setEditError(err instanceof ApiError ? err.message : 'No se pudo actualizar el usuario.');
    } finally {
      setEditGuardando(false);
    }
  };

  const toggleEstado = async (u: Usuario) => {
    setError(null);
    setNota(null);
    try {
      await apiFetch(`/api/usuarios/${u.id_usuario}`, {
        method: 'PUT',
        body: JSON.stringify({ estado: !u.estado }),
      });
      setNota(u.estado ? 'Usuario desactivado.' : 'Usuario activado.');
      await cargar();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo cambiar el estado.');
    }
  };

  const abrirEliminar = (u: Usuario) => {
    setDeleteUsuario(u);
    setDeleteOpen(true);
  };

  const confirmarEliminar = async () => {
    if (!deleteUsuario) return;
    setError(null);
    setNota(null);
    try {
      await apiFetch(`/api/usuarios/${deleteUsuario.id_usuario}`, { method: 'DELETE' });
      setDeleteOpen(false);
      setNota('Usuario eliminado.');
      await cargar();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo eliminar el usuario.');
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
    <Paper elevation={4} sx={{ padding: 4, width: '100%', maxWidth: 950, margin: 'auto' }}>
      <Typography variant="h5" gutterBottom sx={{ fontWeight: 'bold', mb: 3, textAlign: 'center' }}>
        Usuarios
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {nota && <Alert severity="success" sx={{ mb: 2 }}>{nota}</Alert>}

      <Typography variant="h6" sx={{ mb: 2 }}>Crear usuario</Typography>
      <form onSubmit={crearUsuario}>
        {errorForm && <Alert severity="error" sx={{ mb: 2 }}>{errorForm}</Alert>}
        <Grid container spacing={2} sx={{ mb: 4 }}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField label="Usuario" fullWidth value={usuario} onChange={(e) => setUsuario(soloAlfanumericoSinEspacios(e.target.value))} required />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField label="Nombre" fullWidth value={nombre} onChange={(e) => setNombre(soloLetras(e.target.value))} required />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField label="Contraseña" type="password" fullWidth value={password} onChange={(e) => setPassword(e.target.value)} helperText="Mínimo 8 caracteres" required />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField select label="Rol" fullWidth value={rol} onChange={(e) => setRol(e.target.value)}>
              {ROLES.map((r) => <MenuItem key={r} value={r}>{r}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12 }}>
            <Button type="submit" variant="contained" color="primary" disabled={guardando || !usuario.trim() || !nombre.trim() || password.length < 8}>
              {guardando ? <CircularProgress size={22} color="inherit" /> : 'Crear usuario'}
            </Button>
          </Grid>
        </Grid>
      </form>

      <Divider sx={{ mb: 3 }} />

      <Typography variant="h6" sx={{ mb: 1 }}>Usuarios registrados</Typography>
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell><b>#</b></TableCell>
              <TableCell><b>Usuario</b></TableCell>
              <TableCell><b>Nombre</b></TableCell>
              <TableCell><b>Rol</b></TableCell>
              <TableCell><b>Estado</b></TableCell>
              <TableCell align="center"><b>Acciones</b></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {usuarios.map((u) => (
              <TableRow key={u.id_usuario} hover>
                <TableCell>#{u.id_usuario}</TableCell>
                <TableCell>{u.usuario}</TableCell>
                <TableCell>{u.nombre}</TableCell>
                <TableCell>{u.rol}</TableCell>
                <TableCell>
                  <Chip label={u.estado ? 'Activo' : 'Inactivo'} size="small" color={u.estado ? 'success' : 'default'} />
                </TableCell>
                <TableCell align="center">
                  <IconButton color="primary" size="small" onClick={() => abrirEditar(u)}><EditIcon /></IconButton>
                  <Button size="small" color={u.estado ? 'warning' : 'success'} onClick={() => toggleEstado(u)}>
                    {u.estado ? 'Desactivar' : 'Activar'}
                  </Button>
                  <IconButton color="error" size="small" onClick={() => abrirEliminar(u)}><DeleteIcon /></IconButton>
                </TableCell>
              </TableRow>
            ))}
            {usuarios.length === 0 && (
              <TableRow><TableCell colSpan={6} align="center">No hay usuarios.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Editar usuario {editUsuario ? `#${editUsuario.id_usuario}` : ''}</DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
            {editError && <Alert severity="error">{editError}</Alert>}
            <TextField label="Nombre" fullWidth value={editNombre} onChange={(e) => setEditNombre(e.target.value)} />
            <TextField select label="Rol" fullWidth value={editRol} onChange={(e) => setEditRol(e.target.value)}>
              {ROLES.map((r) => <MenuItem key={r} value={r}>{r}</MenuItem>)}
            </TextField>
            <TextField label="Nueva contraseña (opcional)" type="password" fullWidth value={editPassword} onChange={(e) => setEditPassword(e.target.value)} helperText="Déjala vacía para no cambiarla" />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditOpen(false)} color="inherit">Cancelar</Button>
          <Button onClick={guardarEdicion} variant="contained" color="primary" disabled={editGuardando}>
            {editGuardando ? <CircularProgress size={22} color="inherit" /> : 'Guardar'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)}>
        <DialogTitle>Confirmar eliminación</DialogTitle>
        <DialogContent>
          <Typography>
            ¿Eliminar al usuario <b>{deleteUsuario?.usuario}</b>? Esta acción no se puede deshacer.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteOpen(false)} color="inherit">Cancelar</Button>
          <Button onClick={confirmarEliminar} variant="contained" color="error">Eliminar</Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );

}
