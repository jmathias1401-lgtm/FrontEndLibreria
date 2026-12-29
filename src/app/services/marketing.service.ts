import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { Producto } from '../models/producto';

export interface ProductoSugerido {
  idproducto: number;
  nombre: string;
  marca: string;
  presentacion: string;
  precio: number;
  stock: number;
  imagenPath: string;
}

export interface SugerenciasResponse {
  marcas: string[];
  productos: ProductoSugerido[];
}

export interface BusquedaLogRequest {
  termino: string;
  filtrosJson?: string;
  resultadosCount: number;
  origen?: string;
}

export interface ZonaEnvio {
  idzona: number;
  codigoPostal: string;
  ciudad: string;
  departamento: string;
  tarifa: number;
  diasMin: number;
  diasMax: number;
  envioGratisDesde: number;
  activo: boolean;
}

export interface CalculoEnvioResponse {
  encontrada: boolean;
  idzona?: number;
  codigoPostal: string;
  ciudad: string;
  departamento: string;
  tarifaBase: number;
  costoEnvio: number;
  envioGratis: boolean;
  envioGratisDesde?: number;
  montoFaltanteEnvioGratis: number;
  diasMin: number;
  diasMax: number;
  fechaEntregaEstimada: string;
  etiquetaTiempo: string;
}

export interface StockEstado {
  idproducto: number;
  nombre: string;
  stock: number;
  estadoStock: 'DISPONIBLE' | 'ULTIMAS_UNIDADES' | 'AGOTADO';
}

export interface TerminoBuscadoKpi {
  termino: string;
  intentos: number;
  ultimaFecha?: string;
}

export interface ZonaConsultadaKpi {
  zona: string;
  consultas: number;
  costoPromedio: number;
}

export interface MarketingKpiResponse {
  totalBusquedas: number;
  totalZeroResults: number;
  tasaZeroResults: number;
  productosConRecomendacion: number;
  topZeroResults: TerminoBuscadoKpi[];
  topBuscados: TerminoBuscadoKpi[];
  topZonasEnvio: ZonaConsultadaKpi[];
}

@Injectable({
  providedIn: 'root'
})
export class MarketingService {
  private readonly baseUrl = `${environment.apiUrl}/marketing`;

  constructor(private http: HttpClient) { }

  obtenerSugerencias(query: string): Observable<SugerenciasResponse> {
    const q = (query || '').trim();
    if (q.length < 2) {
      return of({ marcas: [], productos: [] });
    }
    const params = new HttpParams().set('q', q);
    return this.http.get<SugerenciasResponse>(`${this.baseUrl}/sugerencias`, { params }).pipe(
      catchError(() => of({ marcas: [], productos: [] }))
    );
  }

  registrarBusqueda(payload: BusquedaLogRequest): void {
    const termino = (payload.termino || '').trim();
    if (termino.length < 2) {
      return;
    }
    this.http.post(`${this.baseUrl}/busqueda-log`, { ...payload, termino }).pipe(
      catchError(() => of(null))
    ).subscribe();
  }

  obtenerRecomendaciones(productIds: number[], limit: number = 6): Observable<Producto[]> {
    const ids = (productIds || []).filter(id => id > 0);
    const params = new HttpParams()
      .set('productIds', ids.join(','))
      .set('limit', String(limit));
    return this.http.get<Producto[]>(`${this.baseUrl}/recomendaciones`, { params }).pipe(
      catchError(() => of([]))
    );
  }

  listarZonasEnvio(): Observable<ZonaEnvio[]> {
    return this.http.get<ZonaEnvio[]>(`${this.baseUrl}/zonas-envio`).pipe(
      catchError(() => of([]))
    );
  }

  calcularTrackingEntrega(query: string, subtotal: number = 0, registrar: boolean = false): Observable<CalculoEnvioResponse> {
    const params = new HttpParams()
      .set('query', (query || '').trim())
      .set('subtotal', String(subtotal || 0))
      .set('registrar', String(registrar));
    return this.http.get<CalculoEnvioResponse>(`${this.baseUrl}/tracking-entrega`, { params });
  }

  verificarStockProductos(productIds: number[]): Observable<StockEstado[]> {
    const ids = (productIds || []).filter(id => id > 0);
    if (ids.length === 0) {
      return of([]);
    }
    const params = new HttpParams().set('productIds', ids.join(','));
    return this.http.get<StockEstado[]>(`${this.baseUrl}/stock-estado`, { params }).pipe(
      catchError(() => of([]))
    );
  }

  obtenerKpisMarketing(): Observable<MarketingKpiResponse> {
    return this.http.get<MarketingKpiResponse>(`${this.baseUrl}/kpis`);
  }
}
