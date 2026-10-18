// src/config/api.ts
export const API_BASE_URL = (import.meta as any).env.VITE_API_URL || 'http://localhost:3000';
// src/renderer/src/config/api.ts
// 
// Si estás usando variables de entorno en Vite, puedes definir VITE_API_URL en un archivo .env en la raíz del frontend
// Si no, asignamos por defecto 'http://localhost:3000'
