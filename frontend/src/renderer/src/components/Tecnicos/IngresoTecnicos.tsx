import { useState } from 'react'
import { TextField, Button, Grid, Paper, Typography, Alert, CircularProgress } from '@mui/material'
import { apiFetch, ApiError } from '../../api/client'
import { soloNumeros, soloLetras, documentoValido, telefonoValido } from '../../utils/validaciones'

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

const REGLAS: Partial<Record<Campo, (v: string) => string | null>> = {
  numero_documento: (v) => (documentoValido(v) ? null : 'Solo números, entre 5 y 10 dígitos'),
  nombre: (v) => (v.trim().length >= 2 ? null : 'Mínimo 2 letras'),
  apellido: (v) => (v.trim().length >= 2 ? null : 'Mínimo 2 letras'),
  telefono: (v) => (telefonoValido(v) ? null : 'Debe tener exactamente 10 números'),
}

const LIMPIAR: Partial<Record<Campo, (v: string) => string>> = {
  numero_documento: soloNumeros,
  telefono: soloNumeros,
  nombre: soloLetras,
  apellido: soloLetras,
}

export default function FormularioTecnico() {
  const [datos, setDatos] = useState(INICIAL)
  const [errores, setErrores] = useState<Errores>({})
  const [cargando, setCargando] = useState(false)
  const [errorServidor, setErrorServidor] = useState<string | null>(null)
  const [nota, setNota] = useState<string | null>(null)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    const campo = name as Campo
    const limpio = (LIMPIAR[campo]?.(value) ?? value).slice(0, MAX[campo])

    setDatos((prev) => ({ ...prev, [campo]: limpio }))
    const mensaje = REGLAS[campo]?.(limpio) ?? null
    setErrores((prev) => ({ ...prev, [campo]: mensaje ?? undefined }))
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

    setErrorServidor(null)
    setNota(null)
    setCargando(true)
    try {
      const resultado = await apiFetch<{ success: boolean; id_tecnico: number }>('/api/tecnicos', {
        method: 'POST',
        body: JSON.stringify({
          numero_documento: datos.numero_documento,
          nombre: datos.nombre.trim(),
          apellido: datos.apellido.trim(),
          telefono: datos.telefono
        }),
      })

      setNota(`¡Técnico registrado con éxito (ID: #${resultado.id_tecnico})!`)
      setDatos(INICIAL)
      setErrores({})
    } catch (error) {
      setErrorServidor(error instanceof ApiError ? error.message : 'No se pudo conectar con el servidor backend.')
    } finally {
      setCargando(false)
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

  const camposObligatorios: Campo[] = ['numero_documento', 'nombre', 'apellido', 'telefono']
  const hayErrores = Object.values(errores).some((m) => m != null && m !== '')
  const faltanObligatorios = camposObligatorios.some((c) => !datos[c].trim())
  const botonDeshabilitado = cargando || hayErrores || faltanObligatorios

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

          {nota && (
            <Grid size={{ xs: 12 }}>
              <Alert severity="success">{nota}</Alert>
            </Grid>
          )}

          {errorServidor && (
            <Grid size={{ xs: 12 }}>
              <Alert severity="error">{errorServidor}</Alert>
            </Grid>
          )}

          <Grid size={{ xs: 12 }}>
            <Button fullWidth type="submit" variant="contained" color="primary" size="large" sx={{ mt: 2 }} disabled={botonDeshabilitado}>
              {cargando ? <CircularProgress size={24} color="inherit" /> : 'Guardar Técnico en el Sistema'}
            </Button>
          </Grid>

        </Grid>
      </form>
    </Paper>
  )
}