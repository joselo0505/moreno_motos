import { useState } from 'react';
import { ThemeProvider, createTheme, CssBaseline, Box, Drawer, List, ListItem, ListItemButton, ListItemText, Typography, AppBar, Toolbar } from '@mui/material';
import GestionTaller from './components/Taller/GestionTaller';
import ListaReparaciones from './components/Facturacion/GestionReparaciones';
import GestionTecnicos from './components/Tecnicos/GestionTecnicos';
import GestionHistorial from './components/clientes/GestionHistorial';
const temaMotos = createTheme({
  palette: {
    background: { default: '#f0f2f5' },
    primary: { main: '#4446e1' },
  },
  shape: { borderRadius: 8 },
});

const anchoMenu = 240; // Ancho del menú lateral en píxeles

export default function App() {
  // Esta variable 'moduloActual' recuerda qué botón presionó el usuario. Por defecto inicia en 'taller'.
  const [moduloActual, setModuloActual] = useState('taller');

  return (
    <ThemeProvider theme={temaMotos}>
      <CssBaseline />
      
      {/* Box principal con display: 'flex' para poner el Menú al lado del Cuadro */}
      <Box sx={{ display: 'flex', minHeight: '100vh' }}>
        
        {/* 1. BARRA SUPERIOR */}
        <AppBar position="fixed" sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}>
          <Toolbar>
            <Typography variant="h6" noWrap sx={{component : "div", fontWeight : "bold"}}>
              Moreno Motos Herramientas SAS
            </Typography>
          </Toolbar>
        </AppBar>

        {/* 2. MENÚ LATERAL IZQUIERDO (Drawer) */}
        <Drawer
          variant="permanent"
          sx={{
            width: anchoMenu,
            flexShrink: 0,
            [`& .MuiDrawer-paper`]: { width: anchoMenu, boxSizing: 'border-box' },
          }}
        >
          <Toolbar /> {/* Espacio vacío para que el menú no quede tapado por la barra superior */}
          <Box sx={{ overflow: 'auto', marginTop: 2 }}>
            <List>
              {/* Botón Taller */}
              <ListItem disablePadding>
                <ListItemButton 
                  selected={moduloActual === 'taller'} 
                  onClick={() => setModuloActual('taller')}
                >
                  <ListItemText primary="🛠️ Taller y OT" />
                </ListItemButton>
              </ListItem>

              {/* Botón Inventario */}
              <ListItem disablePadding>
                <ListItemButton 
                  selected={moduloActual === 'inventario'} 
                  onClick={() => setModuloActual('inventario')}
                >
                  <ListItemText primary="📦 Inventario" />
                </ListItemButton>
              </ListItem>

              {/* Botón Facturación */}
              <ListItem disablePadding>
                <ListItemButton 
                  selected={moduloActual === 'facturacion'} 
                  onClick={() => setModuloActual('facturacion')}
                >
                  <ListItemText primary="🧾 Facturación (Aliaddo)" />
                </ListItemButton>
              </ListItem>

              {/* Botón Clientes */}
              <ListItem disablePadding>
                <ListItemButton 
                  selected={moduloActual === 'clientes'} 
                  onClick={() => setModuloActual('clientes')}
                >
                  <ListItemText primary="👥 Clientes y historia." />
                </ListItemButton>
              </ListItem>

              <ListItem disablePadding>
                <ListItemButton 
                  selected={moduloActual === 'tecnicos'} 
                  onClick={() => setModuloActual('tecnicos')}
                >
                  <ListItemText primary="👨‍🔧 Agregar Técnicos" />
                </ListItemButton>
              </ListItem>
            </List>
          </Box>
        </Drawer>

        {/* 3. EL "CUADRO" DINÁMICO (Área de trabajo a la derecha) */}
        <Box component="main" sx={{ flexGrow: 1, p: 4 }}>
          <Toolbar /> {/* Espacio para no chocar con la barra superior */}
          
          {/* Aquí decidimos qué mostrar según el botón seleccionado */}
          {moduloActual === 'taller' && <GestionTaller />}
          
          {moduloActual === 'inventario' && (
            <Typography variant="h4">Aquí irá el módulo de Inventario</Typography>
          )}
          
          {moduloActual === 'facturacion' && <ListaReparaciones/>}
          
          {moduloActual === 'clientes' && <GestionHistorial />}

          {moduloActual === 'tecnicos' && <GestionTecnicos/>}

          
        </Box>

      </Box>
    </ThemeProvider>
  );
}