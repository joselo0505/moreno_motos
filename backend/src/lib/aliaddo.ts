/**
 * Integración con la API de Aliaddo (facturación electrónica).
 *
 * TODO: Pendiente de confirmar el endpoint y el formato exacto con la
 * documentación de Aliaddo. La comunicación es HTTPS + POST + JSON y el token
 * debe ir en el header `Authorization: Bearer <token>` (nunca en la URL).
 *
 * Cuando se confirme, aquí debe ir la llamada real y devolver el CUFE
 * (RN-021) y el estado de aceptación/rechazo (RN-020).
 */
export interface ResultadoAliaddo {
  aceptada: boolean;
  cufe?: string;
  mensaje?: string;
}

export async function emitirFacturaAliaddo(_factura: unknown): Promise<ResultadoAliaddo> {
  // TODO: implementar la llamada REST real a Aliaddo.
  throw new Error('ALIADDO_PENDIENTE');
}
