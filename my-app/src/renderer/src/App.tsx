import { useState, useEffect } from 'react'

// 1. Definimos la estructura de la base de datos
interface Registro {
  id_cc_cliente: number;
  nombre: string;
  placa: string;
  orden_trabajo: string;
  tecnico: string;
  procedimientos_realizados: string;
  repuestos_usados: string;
}

declare global {
  interface Window {
    api: {
      insertarDato: (datos: Registro) => Promise<number>;
      obtenerDatos: () => Promise<Registro[]>;
      buscarCedula: (cedula: number) => Promise<Registro[]>;
      buscarPlaca: (placa: string) => Promise<Registro[]>;
    }
  }
}

function App() {
  const [datos, setDatos] = useState<Registro[]>([])
  const [busquedaCedula, setBusquedaCedula] = useState('')
  const [busquedaPlaca, setBusquedaPlaca] = useState('')

  const [formulario, setFormulario] = useState<Registro>({
    id_cc_cliente: 0,
    nombre: '',
    placa: '',
    orden_trabajo: 'Iniciado',
    tecnico: '',
    procedimientos_realizados: '',
    repuestos_usados: ''
  })

  const cargarDatos = async () => {
    const resultados = await window.api.obtenerDatos()
    setDatos(resultados)
  }

  useEffect(() => {
    cargarDatos()
  }, [])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormulario({
      ...formulario,
      [name]: name === 'id_cc_cliente' ? Number(value) : value
    })
  }

  const inyectarDato = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!formulario.id_cc_cliente || !formulario.placa) {
      alert('La cédula y la placa son obligatorias')
      return
    }
    await window.api.insertarDato(formulario)
    cargarDatos()
    setFormulario({ ...formulario, id_cc_cliente: 0, nombre: '', placa: '', procedimientos_realizados: '', repuestos_usados: '' })
  }

  const buscarPorCedula = async () => {
    if (!busquedaCedula) return cargarDatos()
    const resultados = await window.api.buscarCedula(Number(busquedaCedula))
    setDatos(resultados)
  }

  const buscarPorPlaca = async () => {
    if (!busquedaPlaca) return cargarDatos()
    const resultados = await window.api.buscarPlaca(busquedaPlaca)
    setDatos(resultados)
  }

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', maxWidth: '1200px', margin: '0 auto' }}>
      <h1>Taller de Motos - Control de Ingresos</h1>
      
      <form onSubmit={inyectarDato} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', background: '#333', padding: '20px', borderRadius: '8px', marginBottom: '30px' }}>
        
        <div>
          <label>Cédula Cliente:</label><br/>
          <input 
            type="number" 
            name="id_cc_cliente" 
            value={formulario.id_cc_cliente || ''} 
            onChange={handleChange} 
            required 
            style={{ width: '100%', padding: '8px' }} 
            placeholder="Ej: 1020304050" 
          />
        </div>
        
        <div>
          <label>Nombre Completo:</label><br/>
          <input 
            type="text" 
            name="nombre" 
            value={formulario.nombre} 
            onChange={handleChange} 
            style={{ width: '100%', padding: '8px' }} 
            placeholder="Ej: Carlos Ramírez" 
          />
        </div>
        
        <div>
          <label>Placa Moto:</label><br/>
          <input 
            type="text" 
            name="placa" 
            value={formulario.placa} 
            onChange={handleChange} 
            required 
            style={{ width: '100%', padding: '8px' }} 
            placeholder="Ej: ABC-12D" 
          />
        </div>
        
        <div>
          <label>Estado de Orden:</label><br/>
          <select name="orden_trabajo" value={formulario.orden_trabajo} onChange={handleChange} style={{ width: '100%', padding: '8px' }}>
            <option value="Iniciado">Iniciado</option>
            <option value="En proceso">En proceso</option>
            <option value="Finalizado">Finalizado</option>
          </select>
        </div>
        
        <div style={{ gridColumn: 'span 2' }}>
          <label>Técnico Asignado:</label><br/>
          <input 
            type="text" 
            name="tecnico" 
            value={formulario.tecnico} 
            onChange={handleChange} 
            style={{ width: '100%', padding: '8px' }} 
            placeholder="Ej: Juan Pérez" 
          />
        </div>
        
        <div style={{ gridColumn: 'span 2' }}>
          <label>Procedimientos Realizados:</label><br/>
          <textarea 
            name="procedimientos_realizados" 
            value={formulario.procedimientos_realizados} 
            onChange={handleChange} 
            rows={3} 
            style={{ width: '100%', padding: '8px' }} 
            placeholder="Describa aquí el trabajo a realizar... (Ej: Mantenimiento general, cambio de aceite y ajuste de válvulas)" 
          />
        </div>
        
        <div style={{ gridColumn: 'span 2' }}>
          <label>Repuestos Usados:</label><br/>
          <textarea 
            name="repuestos_usados" 
            value={formulario.repuestos_usados} 
            onChange={handleChange} 
            rows={2} 
            style={{ width: '100%', padding: '8px' }} 
            placeholder="Indique los repuestos... (Ej: 1x Cuarto de aceite Motul, 1x Bujía NGK)" 
          />
        </div>

        <button type="submit" style={{ gridColumn: 'span 2', padding: '10px', background: '#007BFF', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>
          Guardar Registro
        </button>
      </form>

      {/* Botones de búsqueda */}
      <div style={{ display: 'flex', gap: '20px', marginBottom: '20px' }}>
        <div>
          <input 
            type="number" 
            placeholder="Ej: 1020304050" 
            value={busquedaCedula} 
            onChange={(e) => setBusquedaCedula(e.target.value)} 
            style={{ padding: '8px', marginRight: '5px' }} 
          />
          <button onClick={buscarPorCedula} style={{ padding: '8px' }}>Buscar CC</button>
        </div>
        <div>
          <input 
            type="text" 
            placeholder="Ej: ABC-12D" 
            value={busquedaPlaca} 
            onChange={(e) => setBusquedaPlaca(e.target.value.toUpperCase())} 
            style={{ padding: '8px', marginRight: '5px' }} 
          />
          <button onClick={buscarPorPlaca} style={{ padding: '8px' }}>Buscar Placa</button>
        </div>
        <button onClick={cargarDatos} style={{ padding: '8px', marginLeft: 'auto' }}>Mostrar Todos</button>
      </div>

      {/* Tabla de resultados */}
      <table border={1} cellPadding={8} style={{ borderCollapse: 'collapse', width: '100%', textAlign: 'left' }}>
        <thead style={{ background: '#110b0b' }}>
          <tr>
            <th>Cédula</th>
            <th>Nombre</th>
            <th>Placa</th>
            <th>Estado</th>
            <th>Técnico</th>
            <th>Procedimientos</th>
            <th>Repuestos</th>
          </tr>
        </thead>
        <tbody>
          {datos.map((fila) => (
            <tr key={fila.id_cc_cliente}>
              <td>{fila.id_cc_cliente}</td>
              <td>{fila.nombre}</td>
              <td><strong>{fila.placa}</strong></td>
              <td>
                <span style={{ 
                  padding: '4px 8px', borderRadius: '4px', fontSize: '0.9em',
                  background: fila.orden_trabajo === 'Finalizado' ? '#f1eeee' : fila.orden_trabajo === 'En proceso' ? '#f3f1ef' : '#0b0202' 
                }}>
                  {fila.orden_trabajo}
                </span>
              </td>
              <td>{fila.tecnico}</td>
              <td>{fila.procedimientos_realizados}</td>
              <td>{fila.repuestos_usados}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default App