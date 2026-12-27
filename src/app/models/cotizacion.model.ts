export interface DetalleCotizacion {
  iddetallecotizacion?: number;
  unidades: number;
  costounidad: number;
  descuentounidad?: number;
  subtotal: number;
  total: number;
  producto?: {
    idproducto: number;
    nombre?: string;
    codigo?: string;
    preciounidad?: number;
    stock?: number;
  };
}

export interface Cotizacion {
  idcotizacion?: number;
  serie?: string;
  correlativo?: string;
  fechaEmision?: string;
  fechaVencimiento?: string;
  subtotal: number;
  descuento: number;
  igv: number;
  total: number;
  observaciones?: string;
  estadoCotizacion?: 'PENDIENTE' | 'APROBADA' | 'RECHAZADA' | 'VENCIDA' | 'CONVERTIDA' | string;
  cliente?: {
    idcliente: number;
    nombres?: string;
    apellidos?: string;
    razonsocial?: string;
    numerodocumento?: string;
    telefono?: string;
  };
  empleado?: {
    idempleado: number;
    nombres?: string;
    apellidos?: string;
  };
  detalles?: DetalleCotizacion[];
}

export interface DetalleCotizacionRequest {
  productoId: number;
  unidades: number;
  costounidad: number;
  descuentounidad: number;
  subtotal: number;
  total: number;
}

export interface CotizacionRequest {
  idcotizacion?: number;
  serie?: string;
  correlativo?: string;
  fechaEmision?: string;
  fechaVencimiento?: string;
  subtotal: number;
  descuento: number;
  igv: number;
  total: number;
  observaciones?: string;
  estadoCotizacion?: string;
  clienteId?: number | null;
  empleadoId?: number | null;
  detalles: DetalleCotizacionRequest[];
}
