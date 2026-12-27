import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Cotizacion, CotizacionRequest } from '../models/cotizacion.model';

@Injectable({
  providedIn: 'root'
})
export class CotizacionService {
  private baseUrl = `${environment.apiUrl}/cotizacion`;

  constructor(private http: HttpClient) {}

  listar(estado?: string): Observable<Cotizacion[]> {
    let params = new HttpParams();
    if (estado) {
      params = params.set('estado', estado);
    }
    return this.http.get<Cotizacion[]>(this.baseUrl, { params });
  }

  obtenerPorId(id: number): Observable<Cotizacion> {
    return this.http.get<Cotizacion>(`${this.baseUrl}/${id}`);
  }

  guardar(cotizacion: CotizacionRequest): Observable<any> {
    return this.http.post<any>(this.baseUrl, cotizacion);
  }

  cambiarEstado(id: number, estado: string): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}/${id}/estado`, { estado });
  }

  eliminar(id: number): Observable<any> {
    return this.http.delete<any>(`${this.baseUrl}/${id}`);
  }
}
