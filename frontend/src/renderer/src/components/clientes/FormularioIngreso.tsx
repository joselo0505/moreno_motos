import { useState } from 'react'
import { TextField, Button, Grid, Paper, Typography } from '@mui/material'
import { API_BASE_URL } from '../../../config/api'

const INICIAL = {
  numero_documento: '',
  nombre: '',
  apellido: '',
  telefono: '',
  email: '',
  direccion: '',
  placa: '',
  marca: '',
}

type Campo = keyof typeof INICIAL
type Errores = Partial<Record<Campo, string>>

// Largo máximo por campo (se aplica en el input y en handleChange)
const MAX: Record<Campo, number> = {
  numero_documento: 10,
  nombre: 50,
  apellido: 50,
  telefono: 10,
  email: 100,
  direccion: 100,
  placa: 6,
  marca: 30,
}

// Qué caracteres se permiten mientras el usuario escribe
const soloNumeros = (v: string) => v.replace(/\D/g, '')
const soloLetras = (v: string) => v.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, '')

const LIMPIAR: Partial<Record<Campo, (v: string) => string>> = {
  numero_documento: soloNumeros,
  telefono: soloNumeros,
  nombre: soloLetras,
  apellido: soloLetras,
  placa: (v) => v.replace(/[^a-zA-Z0-9]/g, '').toUpperCase(),
  marca: (v) => v.replace(/[^a-zA-Z0-9\s]/g, ''),
}

// Reglas al enviar: devuelven el mensaje de error o null si está bien
const REGLAS: Partial<Record<Campo, (v: string) => string | null>> = {
  numero_documento: (v) => (/^\d{5,10}$/.test(v) ? null : 'Solo números, entre 5 y 10 dígitos'),
  nombre: (v) => (v.trim().length >= 2 ? null : 'Mínimo 2 letras'),
  apellido: (v) => (v.trim().length >= 2 ? null : 'Mínimo 2 letras'),
  telefono: (v) => (/^\d{10}$/.test(v) ? null : 'Debe tener exactamente 10 números'),
  email: (v) => (v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? null : 'Correo inválido'),
  placa: (v) => (/^[A-Z]{3}\d{2}[A-Z0-9]$/.test(v) ? null : 'Formato inválido (Ej: ABC12D)'),
  marca: (v) => (v.trim().length >= 2 ? null : 'Mínimo 2 caracteres'),
}

export default function FormularioIngreso() {
  const [datos, setDatos] = useState(INICIAL)
  const [errores, setErrores] = useState<Errores>({})

  // Única función de cambio: filtra, recorta y limpia el error del campo
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    const campo = name as Campo
    const limpio = (LIMPIAR[campo]?.(value) ?? value).slice(0, MAX[campo])

    setDatos((prev) => ({ ...prev, [campo]: limpio }))
    setErrores((prev) => ({ ...prev, [campo]: undefined }))
  }

  const validarFormulario = () => {
    const nuevos: Errores = {}

    for (const campo of Object.keys(REGLAS) as Campo[]) {
      const mensaje = REGLAS[campo]!(datos[campo])
      if (mensaje) nuevos[campo] = mensaje
    }

    setErrores(nuevos)
    return Object.keys(nuevos).length === 0
  }

  const guardarIngresoTaller = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validarFormulario()) return

    const datosCompletos = {
      cliente: {
        numero_documento: datos.numero_documento,
        nombre: datos.nombre.trim(),
        apellido: datos.apellido.trim(),
        telefono: datos.telefono,
        email: datos.email.trim(),
        direccion: datos.direccion.trim(),
      },
      moto: {
        placa: datos.placa,
        marca: datos.marca.trim(),
      },
      reparacion: {
        id_tecnico: 1, // Ajustar según selección de técnico
      },
    }

    try {
      const respuesta = await fetch(`${API_BASE_URL}/api/ordenes`, { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datosCompletos),
      })

      const resultado = await respuesta.json()

      if (resultado.success) {
        alert('¡Ingreso registrado correctamente en la base de datos!')
        setDatos(INICIAL)
        setErrores({})
      } else {
        alert('Error al registrar en la base de datos.')
      }
    } catch (error) {
      alert('No se pudo conectar con el servidor backend.')
      console.error(error)
    }
  }

  // Props comunes de cada campo, para no repetirlas
  const campo = (name: Campo) => ({
    name,
    value: datos[name],
    onChange: handleChange,
    error: !!errores[name],
    helperText: errores[name],
    fullWidth: true,
    variant: 'outlined' as const,
    slotProps: { htmlInput: { maxLength: MAX[name] } },
  })

  return (
    <Paper elevation={4} sx={{ padding: 4, width: '100%', maxWidth: 750, margin: 'auto' }}>
      <Typography variant="h6" gutterBottom sx={{ mb: 3, fontWeight: 'bold' }}>
        Registro de Cliente y Motocicleta
      </Typography>

      <form onSubmit={guardarIngresoTaller} noValidate>
        <Grid container spacing={3}>
          {/* Datos del Cliente */}
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField {...campo('numero_documento')} label="Número de Documento (Cédula)" required />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField {...campo('telefono')} label="Teléfono / Celular" required />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField {...campo('nombre')} label="Nombre" required />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField {...campo('apellido')} label="Apellido" required />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField {...campo('email')} label="Correo Electrónico" type="email" />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField {...campo('direccion')} label="Dirección" />
          </Grid>

          {/* Datos de la Moto */}
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField {...campo('placa')} label="Placa de la Moto" required />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              {...campo('marca')}
              label="Marca"
              placeholder="Ej: Yamaha, AKT, Bajaj"
              required
            />
          </Grid>

          {/* Botón de envío */}
          <Grid size={{ xs: 12 }}>
            <Button fullWidth type="submit" variant="contained" color="primary" size="large">
              Guardar y Asociar Moto al Cliente
            </Button>
          </Grid>
        </Grid>
      </form>
    </Paper>
  )
}
