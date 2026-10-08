import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

// Definimos las funciones del puente
const api = {
  insertarDato: (datos: any) => ipcRenderer.invoke('insertar-dato', datos),
  obtenerDatos: () => ipcRenderer.invoke('obtener-datos'),
  buscarCedula: (cedula: number) => ipcRenderer.invoke('buscar-cedula', cedula),
  buscarPlaca: (placa: string) => ipcRenderer.invoke('buscar-placa', placa)
}

// Exponemos la API al entorno seguro de React
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}