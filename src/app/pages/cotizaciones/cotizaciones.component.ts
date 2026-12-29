import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CotizacionService } from '../../services/cotizacion.service';
import { ClienteService } from '../../services/cliente.service';
import { ProductoService } from '../../services/producto.service';
import { AuthService } from '../../services/auth.service';
import {
  Cotizacion,
  CotizacionRequest,
  DetalleCotizacionRequest
} from '../../models/cotizacion.model';

interface ItemCarritoCotizacion {
  productoId: number;
  nombre: string;
  codigo: string;
  stock: number;
  unidades: number;
  costounidad: number;
  descuentounidad: number;
  subtotal: number;
  total: number;
  precioventa: number;
  precioblister: number;
  preciocaja: number;
  tipoPrecio: 'precioventa' | 'precioblister' | 'preciocaja';
}

@Component({
  selector: 'app-cotizaciones',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './cotizaciones.component.html',
  styleUrls: ['./cotizaciones.component.css']
})
export class CotizacionesComponent implements OnInit {
  cotizaciones: Cotizacion[] = [];
  clientes: any[] = [];
  productos: any[] = [];
  productosFiltrados: any[] = [];

  filtroEstado: string = '';
  busquedaProducto: string = '';
  cargando: boolean = false;
  guardando: boolean = false;
  esAdmin: boolean = false;

  // Formulario de cotización visible
  editandoId: number | null = null;
  clienteSeleccionadoId: number | null = null;
  clienteDni: string = '';
  clienteNombre: string = 'Cliente General';
  buscandoCliente: boolean = false;
  fechaVencimiento: string = '';
  observaciones: string = '';
  descuentoGlobal: number = 0;
  items: ItemCarritoCotizacion[] = [];

  constructor(
    private cotizacionService: CotizacionService,
    private clienteService: ClienteService,
    private productoService: ProductoService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const token: any = this.authService.getDecodedToken();
    const cargoId = Number(token?.idcargo ?? token?.cargoId ?? token?.cargo?.idcargo ?? 0);
    const rol = String(token?.rol ?? token?.role ?? token?.cargo?.nombrecargo ?? '').toUpperCase();
    this.esAdmin = cargoId === 1 || rol.includes('ADMIN');
    this.inicializarFechaVencimiento();
    this.cargarCotizaciones();
    this.cargarClientes();
    this.cargarProductos();
  }

  inicializarFechaVencimiento(): void {
    const hoy = new Date();
    hoy.setDate(hoy.getDate() + 7);
    this.fechaVencimiento = hoy.toISOString().split('T')[0];
  }

  cargarCotizaciones(): void {
    this.cargando = true;
    this.cotizacionService.listar(this.filtroEstado || undefined).subscribe({
      next: (data) => {
        this.cotizaciones = data || [];
        this.cargando = false;
      },
      error: () => {
        this.cargando = false;
      }
    });
  }

  cargarClientes(): void {
    this.clienteService.listar(0, 100).subscribe({
      next: (res: any) => {
        this.clientes = res?.list || (Array.isArray(res) ? res : res?.data || res?.content || []);
      },
      error: () => {}
    });
  }

  cargarProductos(): void {
    this.productoService.getProductos(0, 100).subscribe({
      next: (res: any) => {
        this.productos = res?.list || (Array.isArray(res) ? res : res?.data || res?.content || []);
        this.productosFiltrados = this.productos.slice(0, 12);
      },
      error: () => {}
    });
  }

  filtrarProductos(): void {
    const q = this.busquedaProducto.trim();
    if (!q) {
      this.productosFiltrados = this.productos.slice(0, 12);
      return;
    }
    this.productoService.getProductosBySearch(q).subscribe({
      next: (res: any) => {
        const lista = res?.list || (Array.isArray(res) ? res : res?.data || res?.content || []);
        if (lista.length > 0) {
          this.productosFiltrados = lista.slice(0, 15);
        } else {
          this.productoService.getProductosByCodBarra(q).subscribe({
            next: (resCod: any) => {
              const listaCod = resCod?.list || (Array.isArray(resCod) ? resCod : resCod?.data || []);
              this.productosFiltrados = listaCod.slice(0, 15);
            },
            error: () => {
              this.productosFiltrados = [];
            }
          });
        }
      },
      error: () => {
        this.productosFiltrados = [];
      }
    });
  }

  buscarDniCliente(): void {
    const doc = this.clienteDni.trim();
    if (doc.length !== 8 && doc.length !== 11) {
      alert('Ingrese un DNI (8 dígitos) o RUC (11 dígitos) válido');
      return;
    }
    this.buscandoCliente = true;
    this.clienteService.consultarDocumento(doc).subscribe({
      next: (res: any) => {
        this.buscandoCliente = false;
        if (res && res.exito) {
          this.clienteSeleccionadoId = res.idCliente;
          this.clienteNombre = res.nombreCompleto || 'Cliente encontrado';
        } else {
          alert(res?.mensaje || 'No se pudo identificar el cliente');
        }
      },
      error: (err: any) => {
        this.buscandoCliente = false;
        alert(err.error?.mensaje || 'Documento no encontrado. Verifique la numeración.');
      }
    });
  }

  limpiarCliente(): void {
    this.clienteSeleccionadoId = null;
    this.clienteDni = '';
    this.clienteNombre = 'Cliente General';
  }

  agregarProducto(prod: any): void {
    const pv = Number(prod.precioventa ?? prod.preciounidad ?? prod.precio ?? 0);
    const pb = Number(prod.precioblister ?? 0);
    const pc = Number(prod.preciocaja ?? 0);
    const existente = this.items.find((i) => i.productoId === prod.idproducto);

    if (existente) {
      existente.unidades += 1;
      this.recalcularItem(existente);
      return;
    }

    const nuevo: ItemCarritoCotizacion = {
      productoId: prod.idproducto,
      nombre: prod.nombre || 'Producto',
      codigo: prod.codigo || '',
      stock: Number(prod.stock ?? 0),
      unidades: 1,
      costounidad: pv,
      descuentounidad: 0,
      subtotal: pv,
      total: pv,
      precioventa: pv,
      precioblister: pb,
      preciocaja: pc,
      tipoPrecio: 'precioventa'
    };
    this.items.push(nuevo);
  }

  cambiarTipoPrecio(item: ItemCarritoCotizacion): void {
    if (item.tipoPrecio === 'precioventa') {
      item.costounidad = item.precioventa;
    } else if (item.tipoPrecio === 'precioblister') {
      item.costounidad = item.precioblister || item.precioventa;
    } else if (item.tipoPrecio === 'preciocaja') {
      item.costounidad = item.preciocaja || item.precioventa;
    }
    this.recalcularItem(item);
  }

  recalcularItem(item: ItemCarritoCotizacion): void {
    if (item.unidades < 1) item.unidades = 1;
    if (item.costounidad < 0) item.costounidad = 0;
    if (item.descuentounidad < 0) item.descuentounidad = 0;
    const bruto = item.unidades * item.costounidad;
    const desc = item.unidades * item.descuentounidad;
    item.subtotal = Number(bruto.toFixed(2));
    item.total = Number(Math.max(0, bruto - desc).toFixed(2));
  }

  quitarItem(index: number): void {
    this.items.splice(index, 1);
  }

  get subtotalGeneral(): number {
    return Number(
      this.items.reduce((acc, item) => acc + item.total, 0).toFixed(2)
    );
  }

  get totalGeneral(): number {
    return Number(
      Math.max(0, this.subtotalGeneral - (this.descuentoGlobal || 0)).toFixed(2)
    );
  }

  get igvCalculado(): number {
    const base = this.totalGeneral / 1.18;
    return Number((this.totalGeneral - base).toFixed(2));
  }

  guardarCotizacion(): void {
    if (this.items.length === 0) {
      alert('Agrega al menos un producto a la cotización.');
      return;
    }

    const detalles: DetalleCotizacionRequest[] = this.items.map((i) => ({
      productoId: i.productoId,
      unidades: i.unidades,
      costounidad: i.costounidad,
      descuentounidad: i.descuentounidad,
      subtotal: i.subtotal,
      total: i.total
    }));

    const payload: CotizacionRequest = {
      idcotizacion: this.editandoId ?? undefined,
      serie: 'COT',
      fechaVencimiento: this.fechaVencimiento
        ? new Date(this.fechaVencimiento + 'T23:59:59').toISOString()
        : undefined,
      subtotal: this.subtotalGeneral,
      descuento: this.descuentoGlobal || 0,
      igv: this.igvCalculado,
      total: this.totalGeneral,
      observaciones: this.observaciones,
      estadoCotizacion: 'PENDIENTE',
      clienteId: this.clienteSeleccionadoId,
      detalles
    };

    this.guardando = true;
    this.cotizacionService.guardar(payload).subscribe({
      next: () => {
        this.guardando = false;
        alert('Cotización guardada correctamente.');
        this.limpiarFormulario();
        this.cargarCotizaciones();
      },
      error: () => {
        this.guardando = false;
        alert('No se pudo guardar la cotización.');
      }
    });
  }

  getNombreCliente(cot: Cotizacion): string {
    if (!cot?.cliente) return 'Cliente General';
    const p: any = (cot.cliente as any).persona || cot.cliente;
    const razon = p.razonsocial || p.razonSocial || '';
    const nombrePersona = [p.nombre, p.paterno, p.materno].filter(Boolean).join(' ').trim();
    const nombresAlt = [p.nombres, p.apellidos].filter(Boolean).join(' ').trim();
    return (razon || nombrePersona || nombresAlt || 'Cliente').trim();
  }

  cargarParaEditar(cot: Cotizacion): void {
    this.editandoId = cot.idcotizacion ?? null;
    this.clienteSeleccionadoId = cot.cliente?.idcliente ?? null;
    this.clienteNombre = this.getNombreCliente(cot);
    const p: any = (cot.cliente as any)?.persona || cot.cliente;
    this.clienteDni = String(p?.dni || p?.ruc || p?.numerodocumento || p?.numeroDocumento || '');
    this.observaciones = cot.observaciones || '';
    this.descuentoGlobal = cot.descuento || 0;
    if (cot.fechaVencimiento) {
      this.fechaVencimiento = String(cot.fechaVencimiento).split('T')[0];
    }
    this.items = (cot.detalles || []).map((d) => ({
      productoId: d.producto?.idproducto || 0,
      nombre: d.producto?.nombre || 'Producto',
      codigo: d.producto?.codigo || '',
      stock: d.producto?.stock ?? 0,
      unidades: d.unidades,
      costounidad: d.costounidad,
      descuentounidad: d.descuentounidad || 0,
      subtotal: d.subtotal,
      total: d.total,
      precioventa: d.costounidad,
      precioblister: 0,
      preciocaja: 0,
      tipoPrecio: 'precioventa'
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  limpiarFormulario(): void {
    this.editandoId = null;
    this.limpiarCliente();
    this.observaciones = '';
    this.descuentoGlobal = 0;
    this.items = [];
    this.inicializarFechaVencimiento();
  }

  cambiarEstado(cot: Cotizacion, estado: string): void {
    if (!cot.idcotizacion) return;
    this.cotizacionService.cambiarEstado(cot.idcotizacion, estado).subscribe({
      next: () => {
        alert(`Estado cambiado a ${estado}`);
        this.cargarCotizaciones();
      },
      error: () => {
        alert('No se pudo cambiar el estado.');
      }
    });
  }

  eliminarCotizacion(cot: Cotizacion): void {
    if (!cot.idcotizacion) return;
    const confirmado = confirm(
      `¿Eliminar cotización ${cot.serie || 'COT'}-${cot.correlativo || cot.idcotizacion}?`
    );
    if (confirmado) {
      this.cotizacionService.eliminar(cot.idcotizacion).subscribe({
        next: () => {
          alert('Cotización eliminada.');
          this.cargarCotizaciones();
        },
        error: () => alert('No se pudo eliminar.')
      });
    }
  }

  compartirWhatsApp(cot: Cotizacion): void {
    const num = `${cot.serie || 'COT'}-${cot.correlativo || cot.idcotizacion}`;
    const clienteNombre = this.getNombreCliente(cot);
    const p: any = (cot.cliente as any)?.persona || cot.cliente;
    const tel = (p?.telefono || '').replace(/\D/g, '');
    const lineas = (cot.detalles || [])
      .map(
        (d) =>
          `• ${d.unidades}x ${d.producto?.nombre || 'Producto'} = S/ ${Number(d.total).toFixed(2)}`
      )
      .join('\n');
    const msg = `Hola ${clienteNombre}, te enviamos tu cotización *${num}*:\n${lineas}\n\n*Total: S/ ${Number(cot.total).toFixed(2)}*`;
    const base = tel ? `https://wa.me/51${tel}` : 'https://wa.me/';
    const url = `${base}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  }

  descargarPdf(cot: Cotizacion): void {
    const num = `${cot.serie || 'COT'}-${cot.correlativo || cot.idcotizacion}`;
    const clienteNombre = this.getNombreCliente(cot);
    const p: any = (cot.cliente as any)?.persona || cot.cliente;
    const docCliente = p?.dni || p?.ruc || p?.numerodocumento || p?.numeroDocumento || '-';
    const fechaEmision = cot.fechaEmision ? new Date(cot.fechaEmision).toLocaleDateString('es-PE') : '-';
    const fechaVenc = cot.fechaVencimiento ? new Date(cot.fechaVencimiento).toLocaleDateString('es-PE') : '-';

    const filas = (cot.detalles || [])
      .map(
        (d, idx) => `
        <tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td>${d.producto?.nombre || 'Producto'}</td>
          <td style="text-align:center;">${d.unidades}</td>
          <td style="text-align:right;">S/ ${Number(d.costounidad || 0).toFixed(2)}</td>
          <td style="text-align:right;">S/ ${Number(d.descuentounidad || 0).toFixed(2)}</td>
          <td style="text-align:right;"><strong>S/ ${Number(d.total || 0).toFixed(2)}</strong></td>
        </tr>`
      )
      .join('');

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Cotización ${num}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 24px; color: #222; }
          .header { display: flex; justify-content: space-between; border-bottom: 2px solid #0d6efd; padding-bottom: 12px; margin-bottom: 16px; }
          .title { font-size: 22px; font-weight: bold; color: #0d6efd; }
          .info { margin-bottom: 16px; font-size: 13px; line-height: 1.6; }
          table { width: 100%; border-collapse: collapse; font-size: 13px; }
          th, td { border: 1px solid #ddd; padding: 8px; }
          th { background-color: #f4f6f9; text-align: left; }
          .totales { margin-top: 16px; width: 260px; margin-left: auto; font-size: 14px; }
          .totales div { display: flex; justify-content: space-between; padding: 4px 0; }
          .total-final { border-top: 2px solid #222; font-size: 16px; font-weight: bold; margin-top: 4px; padding-top: 6px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="title">COTIZACIÓN</div>
            <div>N° ${num}</div>
          </div>
          <div style="text-align:right; font-size:13px;">
            <div><strong>Emisión:</strong> ${fechaEmision}</div>
            <div><strong>Válida hasta:</strong> ${fechaVenc}</div>
            <div><strong>Estado:</strong> ${cot.estadoCotizacion || 'PENDIENTE'}</div>
          </div>
        </div>
        <div class="info">
          <div><strong>Cliente:</strong> ${clienteNombre}</div>
          <div><strong>DNI / RUC:</strong> ${docCliente}</div>
          ${cot.observaciones ? `<div><strong>Observaciones:</strong> ${cot.observaciones}</div>` : ''}
        </div>
        <table>
          <thead>
            <tr>
              <th style="width:40px; text-align:center;">#</th>
              <th>Producto</th>
              <th style="width:70px; text-align:center;">Cant.</th>
              <th style="width:95px; text-align:right;">Precio</th>
              <th style="width:85px; text-align:right;">Desc/u</th>
              <th style="width:105px; text-align:right;">Total</th>
            </tr>
          </thead>
          <tbody>${filas}</tbody>
        </table>
        <div class="totales">
          <div><span>Subtotal:</span><span>S/ ${Number(cot.subtotal || 0).toFixed(2)}</span></div>
          <div><span>Descuento:</span><span>S/ ${Number(cot.descuento || 0).toFixed(2)}</span></div>
          <div><span>IGV (18% incl.):</span><span>S/ ${Number(cot.igv || 0).toFixed(2)}</span></div>
          <div class="total-final"><span>TOTAL:</span><span>S/ ${Number(cot.total || 0).toFixed(2)}</span></div>
        </div>
        <script>window.onload = function() { window.print(); };</script>
      </body>
      </html>
    `;

    const win = window.open('', '_blank', 'width=900,height=700');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
    }
  }

  convertirAVenta(cot: Cotizacion): void {
    if (!cot.detalles || cot.detalles.length === 0) {
      alert('La cotización no tiene productos para vender.');
      return;
    }

    const sinStock: string[] = [];
    const itemsMapeados = cot.detalles.map((d) => {
      const prod: any = d.producto || {};
      let cantidadFinal = d.unidades;
      let tipoPrecio: 'precioventa' | 'precioblister' | 'preciocaja' = 'precioventa';

      if (prod.preciocaja && Number(d.costounidad) === Number(prod.preciocaja)) {
        cantidadFinal = d.unidades * 100;
        tipoPrecio = 'preciocaja';
      } else if (prod.precioblister && Number(d.costounidad) === Number(prod.precioblister)) {
        cantidadFinal = d.unidades * 12;
        tipoPrecio = 'precioblister';
      }

      const stockActual = Number(prod.stock ?? 0);
      if (cantidadFinal > stockActual) {
        sinStock.push(
          `• ${prod.nombre || 'Producto'}: requiere ${cantidadFinal} unid., disponible ${stockActual}`
        );
      }

      const precioUnitarioFinal =
        cantidadFinal > 0 ? Number((d.total / cantidadFinal).toFixed(4)) : d.costounidad;

      return {
        idproducto: prod.idproducto,
        nombre: prod.nombre || 'Producto',
        producto: prod,
        productoOriginal: prod,
        stockDisponible: stockActual,
        cantidad: cantidadFinal,
        precioUnitario: precioUnitarioFinal,
        tipoPrecio,
        subtotal: d.total
      };
    });

    if (sinStock.length > 0) {
      alert(
        `No hay stock suficiente para ejecutar la venta:\n\n${sinStock.join('\n')}`
      );
      return;
    }

    const p: any = (cot.cliente as any)?.persona || cot.cliente;
    const dataVenta = {
      cotizacionId: cot.idcotizacion,
      clienteId: cot.cliente?.idcliente ?? null,
      clienteNombre: this.getNombreCliente(cot),
      clienteDni: String(p?.dni || p?.ruc || ''),
      items: itemsMapeados
    };
    localStorage.setItem('cotizacion_para_venta', JSON.stringify(dataVenta));
    if (cot.idcotizacion) {
      this.cotizacionService.cambiarEstado(cot.idcotizacion, 'VENDIDA').subscribe({
        next: () => this.router.navigate(['/pos']),
        error: () => this.router.navigate(['/pos'])
      });
    } else {
      this.router.navigate(['/pos']);
    }
  }
}
