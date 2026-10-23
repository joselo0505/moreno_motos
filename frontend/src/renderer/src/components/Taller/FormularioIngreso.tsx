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
  diagnostico: '',
  observaciones: '',
}

type Campo = keyof typeof INICIAL
type Errores = Partial<Record<Campo, string>>

const MAX: Record<Campo, number> = {
  numero_documento: 10,
  nombre: 50,
  apellido: 50,
  telefono: 10,
  email: 100,
  direccion: 100,
  placa: 6,
  marca: 30,
  diagnostico: 500,
  observaciones: 300,
}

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

const REGLAS: Partial<Record<Campo, (v: string) => string | null>> = {
  numero_documento: (v) => (/^\d{5,10}$/.test(v) ? null : 'Solo números, entre 5 y 10 dígitos'),
  nombre: (v) => (v.trim().length >= 2 ? null : 'Mínimo 2 letras'),
  apellido: (v) => (v.trim().length >= 2 ? null : 'Mínimo 2 letras'),
  telefono: (v) => (/^\d{10}$/.test(v) ? null : 'Debe tener exactamente 10 números'),
  email: (v) => (v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? null : 'Correo inválido'),
  placa: (v) => (/^[A-Z]{3}\d{2}[A-Z0-9]$/.test(v) ? null : 'Formato inválido (Ej: ABC12D)'),
  marca: (v) => (v.trim().length >= 2 ? null : 'Mínimo 2 caracteres'),
  diagnostico: (v) => (v.trim().length >= 5 ? null : 'Ingrese un diagnóstico detallado (mín. 5 caracteres)'),
}

export default function FormularioIngreso() {
  const [datos, setDatos] = useState(INICIAL)
  const [errores, setErrores] = useState<Errores>({})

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
      if (REGLAS[campo]) {
        const mensaje = REGLAS[campo]!(datos[campo] as string)
        if (mensaje) nuevos[campo] = mensaje
      }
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
        diagnostico: datos.diagnostico.trim(),
        observaciones: datos.observaciones.trim(),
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
        alert(`¡Orden #${resultado.id_reparacion} registrada con éxito!`)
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

  const campoProps = (name: Campo) => ({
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
    <Paper elevation={4} sx={{ padding: 4, width: '100%', maxWidth: 800, margin: 'auto' }}>
      <Typography variant="h5" gutterBottom sx={{ mb: 3, fontWeight: 'bold', textAlign: 'center' }}>
        Apertura de Orden de Trabajo (Ingreso Rápido)
      </Typography>

      <form onSubmit={guardarIngresoTaller} noValidate>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12 }}><Typography variant="subtitle1" color="primary" sx={{ fontWeight: 'bold' }}>1. Datos del Cliente</Typography></Grid>
          <Grid size={{ xs: 12, sm: 6 }}><TextField {...campoProps('numero_documento')} label="Cédula" required /></Grid>
          <Grid size={{ xs: 12, sm: 6 }}><TextField {...campoProps('telefono')} label="Teléfono" required /></Grid>
          <Grid size={{ xs: 12, sm: 6 }}><TextField {...campoProps('nombre')} label="Nombre" required /></Grid>
          <Grid size={{ xs: 12, sm: 6 }}><TextField {...campoProps('apellido')} label="Apellido" required /></Grid>
          <Grid size={{ xs: 12, sm: 6 }}><TextField {...campoProps('email')} label="Correo" type="email" /></Grid>
          <Grid size={{ xs: 12, sm: 6 }}><TextField {...campoProps('direccion')} label="Dirección" /></Grid>

          <Grid size={{ xs: 12 }}><Typography variant="subtitle1" color="primary" sx={{ fontWeight: 'bold', mt: 2 }}>2. Datos de la Motocicleta</Typography></Grid>
          <Grid size={{ xs: 12, sm: 6 }}><TextField {...campoProps('placa')} label="Placa" required /></Grid>
          <Grid size={{ xs: 12, sm: 6 }}><TextField {...campoProps('marca')} label="Marca" required /></Grid>

          <Grid size={{ xs: 12 }}><Typography variant="subtitle1" color="primary" sx={{ fontWeight: 'bold', mt: 2 }}>3. Diagnóstico Inicial</Typography></Grid>
          <Grid size={{ xs: 12, sm: 12 }}><TextField {...campoProps('diagnostico')} label="Daño reportado / Diagnóstico" multiline rows={3} required /></Grid>
          <Grid size={{ xs: 12, sm: 12 }}><TextField {...campoProps('observaciones')} label="Observaciones" multiline rows={2} /></Grid>

          <Grid size={{ xs: 12 }}>
            <Button fullWidth type="submit" variant="contained" color="primary" size="large" sx={{ mt: 2 }}>
              Registrar Ingreso de la Moto
            </Button>
          </Grid>
        </Grid>
      </form>
    </Paper>
  )
}