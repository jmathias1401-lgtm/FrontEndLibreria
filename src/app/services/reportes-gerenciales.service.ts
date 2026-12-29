import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface MetodoPagoItem {
  metodo: string;
  cantidad: number;
  monto: number;
}

export interface MatrizDecisionItem {
  indicador: string;
  frecuencia: string;
  riesgo: string;
  decision: string;
  semaforo: 'VERDE' | 'AMBAR' | 'ROJO';
  valorActual: string;
  ruta: string;
}

export interface PulsoEjecutivo {
  ventasNetasHoy: number;
  cantidadVentasHoy: number;
  metaDiaria: number;
  cumplimientoMetaPct: number;
  ventasMismoDiaSemanaPasada: number;
  variacionSemanalPct: number;
  semaforoVentas: 'VERDE' | 'AMBAR' | 'ROJO';

  costoRealHoy: number;
  utilidadBrutaHoy: number;
  margenRealHoyPct: number;
  ventaNetaMes: number;
  costoRealMes: number;
  utilidadBrutaMes: number;
  margenRealMesPct: number;
  coberturaCostoRealPct: number;
  semaforoMargen: 'VERDE' | 'AMBAR' | 'ROJO';

  efectivoHoy: number;
  digitalHoy: number;
  efectivoPct: number;
  digitalPct: number;
  creditoHoyMonto?: number;
  creditoHoyCantidad?: number;
  facturadoTotalHoy?: number;
  desglosePagosHoy: MetodoPagoItem[];

  anulacionesHoyCantidad: number;
  anulacionesHoyMonto: number;
  descuentosHoyCantidad: number;
  descuentosHoyMonto: number;
  semaforoAnulaciones: 'VERDE' | 'AMBAR' | 'ROJO';

  semaforoGlobal: 'VERDE' | 'AMBAR' | 'ROJO';
  topSellersEnQuiebre: number;
  comprobantesRechazados: number;
  comprobantesPendientes: number;
  ventasBajoCostoMes: number;
  cotizacionesPendientes48h: number;
  creditosVencidos: number;
  matrizDecision: MatrizDecisionItem[];
}

export interface StockoutItem {
  idproducto: number;
  nombre: string;
  marca: string;
  stockActual: number;
  unidadesVendidas30d: number;
  ventaDiariaProm: number;
  diasStockRestante: number;
  ultimoCosto: number;
  semaforo: 'VERDE' | 'AMBAR' | 'ROJO';
}

export interface DeadStockItem {
  idproducto: number;
  nombre: string;
  marca: string;
  stock: number;
  costoUnitario: number;
  capitalAtrapado: number;
  ultimaVenta: string;
  diasSinVenta: number;
  semaforo: 'VERDE' | 'AMBAR' | 'ROJO';
}

export interface RiesgoInventario {
  diasStockoutCritico: number;
  diasStockoutAmbar: number;
  diasStockMuertoFiltro: number;
  valorInventarioCosto: number;
  coberturaPromedioDias: number;
  totalRojo: number;
  totalAmbar: number;
  totalVerde: number;
  top20Stockout: StockoutItem[];
  totalProductosMuertos: number;
  capitalAtrapadoTotal: number;
  stockMuerto: DeadStockItem[];
}

export interface EmbudoComercial {
  totalCotizaciones: number;
  cotizacionesConvertidas: number;
  cotizacionesAprobadas: number;
  cotizacionesPendientes: number;
  cotizacionesRechazadas: number;
  cotizacionesVencidas: number;
  cotizacionesPendientesMas48h: number;
  tasaConversionPct: number;
  semaforoCotizaciones: 'VERDE' | 'AMBAR' | 'ROJO';

  totalBusquedasWeb: number;
  totalZeroResultsWeb: number;
  tasaZeroResultsPct: number;
  topZeroResults: { termino: string; intentos: number; ultimaFecha: string }[];

  ticketPromedioHoy: number;
  unidadesPorTicketHoy: number;
  ticketPromedioMes: number;
  unidadesPorTicketMes: number;
  ticketPromedioSemanaActual: number;
  ticketPromedioSemanaAnterior: number;
  semaforoAov: 'VERDE' | 'AMBAR' | 'ROJO';

  desempenoVendedores: {
    idEmpleado: number;
    vendedor: string;
    ventasCerradasMes: number;
    montoVendidoMes: number;
    margenPromedioPct: number;
    descuentosAplicadosMes: number;
    cotizacionesPendientes: number;
    semaforo: 'VERDE' | 'AMBAR' | 'ROJO';
  }[];
}

export interface AuditoriaFinanciera {
  margenMinimoUmbral: number;
  totalPorCobrar: number;
  creditosActivosCount: number;
  montoAlDia: number;
  monto1a15Dias: number;
  monto16a30Dias: number;
  montoMas30Dias: number;
  semaforoCreditos: 'VERDE' | 'AMBAR' | 'ROJO';
  cuentasPorCobrar: {
    idVenta: number;
    comprobante: string;
    cliente: string;
    documento: string;
    fechaVenta: string;
    fechaVencimiento: string;
    diasAtraso: number;
    rangoAntiguedad: string;
    totalVenta: number;
    saldoPendiente: number;
    semaforo: 'VERDE' | 'AMBAR' | 'ROJO';
  }[];

  ventasBajoCostoCount: number;
  ventasMargenBajoCount: number;
  semaforoMargen: 'VERDE' | 'AMBAR' | 'ROJO';
  alertasMargen: {
    idVenta: number;
    comprobante: string;
    fechaVenta: string;
    vendedor: string;
    producto: string;
    unidades: number;
    precioVentaUnitario: number;
    costoCompraUnitario: number;
    margenPct: number;
    perdidaEstimada: number;
    semaforo: 'VERDE' | 'AMBAR' | 'ROJO';
  }[];

  comprobantesAceptados: number;
  comprobantesPendientes: number;
  comprobantesRechazados: number;
  semaforoComprobantes: 'VERDE' | 'AMBAR' | 'ROJO';
  comprobantesElectronicos: {
    idVenta: number;
    tipoComprobante: string;
    comprobante: string;
    fechaVenta: string;
    cliente: string;
    total: number;
    estadoSunat: string;
    observacionSunat: string;
    semaforo: 'VERDE' | 'AMBAR' | 'ROJO';
  }[];
}

export interface ConfiguracionMeta {
  id: number;
  metaDiaria: number;
  margenMinimoAlerta: number;
  diasStockoutCritico: number;
  diasStockoutAmbar: number;
  diasStockMuerto: number;
}

@Injectable({ providedIn: 'root' })
export class ReportesGerencialesService {
  private readonly baseUrl = `${environment.apiUrl}/reportes-gerenciales`;

  constructor(private http: HttpClient) {}

  getPulsoEjecutivo(): Observable<PulsoEjecutivo> {
    return this.http.get<PulsoEjecutivo>(`${this.baseUrl}/pulso-ejecutivo`);
  }

  getRiesgoInventario(diasDeadStock: number = 90): Observable<RiesgoInventario> {
    const params = new HttpParams().set('diasDeadStock', String(diasDeadStock));
    return this.http.get<RiesgoInventario>(`${this.baseUrl}/riesgo-inventario`, { params });
  }

  getEmbudoComercial(): Observable<EmbudoComercial> {
    return this.http.get<EmbudoComercial>(`${this.baseUrl}/embudo-comercial`);
  }

  getAuditoriaFinanciera(): Observable<AuditoriaFinanciera> {
    return this.http.get<AuditoriaFinanciera>(`${this.baseUrl}/auditoria-financiera`);
  }

  getConfiguracion(): Observable<ConfiguracionMeta> {
    return this.http.get<ConfiguracionMeta>(`${this.baseUrl}/configuracion`);
  }

  actualizarConfiguracion(cfg: Partial<ConfiguracionMeta>): Observable<ConfiguracionMeta> {
    return this.http.put<ConfiguracionMeta>(`${this.baseUrl}/configuracion`, cfg);
  }

  abonarCredito(idVenta: number, monto: number): Observable<any> {
    return this.http.post(`${this.baseUrl}/creditos/${idVenta}/abonar`, { monto });
  }

  actualizarEstadoComprobante(idVenta: number, estadoSunat: string, observacion: string): Observable<any> {
    return this.http.put(`${this.baseUrl}/comprobantes/${idVenta}/estado`, { estadoSunat, observacion });
  }
}
