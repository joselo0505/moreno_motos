import { useState } from 'react'
import { TextField, Button, Grid, Paper, Typography } from '@mui/material'
import { API_BASE_URL } from '../../../config/api'

const INICIAL = {
  numero_documento: '',
  nombre: '',
  apellido: '',
  telefono: '',
}

type Campo = keyof typeof INICIAL
type Errores = Partial<Record<Campo, string>>

const MAX: Record<Campo, number> = {
  numero_documento: 10,
  nombre: 50,
  apellido: 50,
  telefono: 10,
}

const soloNumeros = (v: string) => v.replace(/\D/g, '')
const soloLetras = (v: string) => v.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, '')

const LIMPIAR: Partial<Record<Campo, (v: string) => string>> = {
  numero_documento: soloNumeros,
  telefono: soloNumeros,
  nombre: soloLetras,
  apellido: soloLetras,
}

const REGLAS: Partial<Record<Campo, (v: string) => string | null>> = {
  numero_documento: (v) => (/^\d{5,10}$/.test(v) ? null : 'Solo números, entre 5 y 10 dígitos'),
  nombre: (v) => (v.trim().length >= 2 ? null : 'Mínimo 2 letras'),
  apellido: (v) => (v.trim().length >= 2 ? null : 'Mínimo 2 letras'),
  telefono: (v) => (/^\d{10}$/.test(v) ? null : 'Debe tener exactamente 10 números'),
}

export default function FormularioTecnico() {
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

  const guardarTecnico = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validarFormulario()) return

    try {
      const respuesta = await fetch(`${API_BASE_URL}/api/tecnicos`, { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          numero_documento: datos.numero_documento,
          nombre: datos.nombre.trim(),
          apellido: datos.apellido.trim(),
          telefono: datos.telefono
        }),
      })

      const resultado = await respuesta.json()

      if (resultado.success) {
        alert(`¡Técnico registrado con éxito (ID: #${resultado.id_tecnico})!`)
        setDatos(INICIAL)
        setErrores({})
      } else {
        alert(resultado.error || 'Error al registrar el técnico.')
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
    <Paper elevation={4} sx={{ padding: 4, width: '100%', maxWidth: 750, margin: 'auto' }}>
      <Typography variant="h5" gutterBottom sx={{ mb: 3, fontWeight: 'bold', textAlign: 'center' }}>
        Registro de Nuevo Técnico / Mecánico
      </Typography>

      <form onSubmit={guardarTecnico} noValidate>
        <Grid container spacing={3}>
          
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField {...campoProps('numero_documento')} label="Número de Cédula" required />
          </Grid>
          
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField {...campoProps('telefono')} label="Teléfono / Celular" required />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField {...campoProps('nombre')} label="Nombre" required />
          </Grid>
          
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField {...campoProps('apellido')} label="Apellido" required />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Button fullWidth type="submit" variant="contained" color="primary" size="large" sx={{ mt: 2 }}>
              Guardar Técnico en el Sistema
            </Button>
          </Grid>

        </Grid>
      </form>
    </Paper>
  )
}