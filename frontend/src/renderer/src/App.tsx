import { useState } from 'react';
import {
  ThemeProvider, createTheme, CssBaseline, Box, Drawer, List, ListItem,
  ListItemButton, ListItemText, Typography, AppBar, Toolbar, Button, IconButton,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import { SesionProvider, useSesion } from './context/SesionContext';
import Login from './components/Login/Login';
import GestionTaller from './components/Taller/GestionTaller';
import ListaReparaciones from './components/Facturacion/ListaReparaciones';
import GestionFacturas from './components/Facturacion/GestionFacturas';
import Inventario from './components/Inventario/Inventario';
import AlertasStock from './components/Inventario/AlertasStock';
import Usuarios from './components/Usuarios/Usuarios';
import GestionTecnicos from './components/Tecnicos/GestionTecnicos';
import GestionHistorial from './components/clientes/GestionHistorial';

const temaMotos = createTheme({
  palette: {
    background: { default: '#f0f2f5' },
    primary: { main: '#4446e1' },
  },
  shape: { borderRadius: 8 },
});

const anchoMenu = 240;

const ROLES = {
  TECNICO: 'Tecnico de taller',
  SUPERVISOR: 'Supervisor',
  ADMIN: 'Administrador',
  CAJERO: 'Cajero',
};

interface ItemMenu {
  id: string;
  texto: string;
  roles: string[]; // vacío = cualquier rol autenticado
}

const MENU: ItemMenu[] = [
  { id: 'taller', texto: '🛠️ Taller y OT', roles: [ROLES.TECNICO, ROLES.SUPERVISOR, ROLES.ADMIN] },
  { id: 'reparaciones', texto: '🔧 Reparaciones', roles: [ROLES.TECNICO, ROLES.SUPERVISOR, ROLES.ADMIN] },
  { id: 'facturacion', texto: '🧾 Facturación', roles: [ROLES.ADMIN, ROLES.CAJERO, ROLES.SUPERVISOR] },
  { id: 'inventario', texto: '📦 Inventario', roles: [ROLES.ADMIN, ROLES.SUPERVISOR] },
  { id: 'alertas', texto: '⚠️ Alertas de stock', roles: [ROLES.ADMIN, ROLES.SUPERVISOR] },
  { id: 'clientes', texto: '👥 Clientes e historial', roles: [] },
  { id: 'tecnicos', texto: '👨‍🔧 Técnicos', roles: [ROLES.ADMIN, ROLES.SUPERVISOR] },
  { id: 'usuarios', texto: '👤 Usuarios', roles: [ROLES.ADMIN] },
];

export default function App() {
  return (
    <SesionProvider>
      <ThemeProvider theme={temaMotos}>
        <CssBaseline />
        <Contenido />
      </ThemeProvider>
    </SesionProvider>
  );
}

function Contenido() {
  const { token, rol, nombre, logout } = useSesion();
  if (!token) {
    return <Login />;
  }
  return <PanelPrincipal rol={rol} nombre={nombre} logout={logout} />;
}

function PanelPrincipal({
  rol,
  nombre,
  logout,
}: {
  rol: string | null;
  nombre: string | null;
  logout: () => void;
}) {
  const [moduloActual, setModuloActual] = useState('taller');
  const [openMenu, setOpenMenu] = useState(false);

  const itemsVisibles = MENU.filter(
    (item) => item.roles.length === 0 || (rol ? item.roles.includes(rol) : false)
  );
  const moduloEfectivo = itemsVisibles.some((i) => i.id === moduloActual)
    ? moduloActual
    : itemsVisibles[0]?.id ?? 'taller';

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppBar position="fixed" sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}>
        <Toolbar sx={{ justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <IconButton color="inherit" edge="start" onClick={() => setOpenMenu(true)} aria-label="Abrir menú">
              <MenuIcon />
            </IconButton>
            <Typography variant="h6" noWrap sx={{ fontWeight: 'bold' }}>
              Moreno Motos Herramientas SAS
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            {nombre && (
              <Typography variant="body2" noWrap>
                {nombre} {rol ? `(${rol})` : ''}
              </Typography>
            )}
            <Button color="inherit" variant="outlined" size="small" onClick={logout}>
              Salir
            </Button>
          </Box>
        </Toolbar>
      </AppBar>

      <Drawer
        variant="temporary"
        open={openMenu}
        onClose={() => setOpenMenu(false)}
        sx={{
          width: anchoMenu,
          flexShrink: 0,
          [`& .MuiDrawer-paper`]: { width: anchoMenu, boxSizing: 'border-box' },
        }}
      >
        <Toolbar />
        <Box sx={{ overflow: 'auto', marginTop: 2 }}>
          <List>
            {itemsVisibles.map((item) => (
              <ListItem key={item.id} disablePadding>
                <ListItemButton
                  selected={moduloEfectivo === item.id}
                  onClick={() => {
                    setModuloActual(item.id);
                    setOpenMenu(false);
                  }}
                >
                  <ListItemText primary={item.texto} />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        </Box>
      </Drawer>

      <Box component="main" sx={{ flexGrow: 1, p: 4, height: '100vh', overflowY: 'auto' }}>
        <Toolbar />
        {moduloEfectivo === 'taller' && <GestionTaller />}
        {moduloEfectivo === 'reparaciones' && <ListaReparaciones />}
        {moduloEfectivo === 'facturacion' && <GestionFacturas />}
        {moduloEfectivo === 'inventario' && <Inventario />}
        {moduloEfectivo === 'alertas' && <AlertasStock />}
        {moduloEfectivo === 'clientes' && <GestionHistorial />}
        {moduloEfectivo === 'tecnicos' && <GestionTecnicos />}
        {moduloEfectivo === 'usuarios' && <Usuarios />}
      </Box>
    </Box>
  );
}
