import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import {
  AuditoriaFinanciera,
  EmbudoComercial,
  ReportesGerencialesService,
  RiesgoInventario
} from '../../../services/reportes-gerenciales.service';

@Component({
  selector: 'app-reports-gerenciales',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './reports-gerenciales.component.html',
  styleUrl: './reports-gerenciales.component.css'
})
export class ReportsGerencialesComponent implements OnInit {
  activeTab: 'inventario' | 'embudo' | 'auditoria' = 'inventario';
  loading = false;

  // Tab 1: Riesgo Inventario
  diasDeadStock = 90;
  riesgo: RiesgoInventario | null = null;

  // Tab 2: Embudo Comercial
  embudo: EmbudoComercial | null = null;

  // Tab 3: Auditoría Financiera
  auditoria: AuditoriaFinanciera | null = null;
  abonoMontos: { [idVenta: number]: number } = {};

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private reportesService: ReportesGerencialesService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    const path = this.route.snapshot.routeConfig?.path || '';
    if (path.includes('embudo')) {
      this.activeTab = 'embudo';
    } else if (path.includes('auditoria')) {
      this.activeTab = 'auditoria';
    } else {
      this.activeTab = 'inventario';
    }
    this.cargarTabActual();
  }

  cambiarTab(tab: 'inventario' | 'embudo' | 'auditoria'): void {
    this.activeTab = tab;
    const routeMap = {
      inventario: '/reports/riesgo-inventario',
      embudo: '/reports/embudo-comercial',
      auditoria: '/reports/auditoria-financiera'
    };
    this.router.navigate([routeMap[tab]], { replaceUrl: true });
    this.cargarTabActual();
  }

  cargarTabActual(): void {
    if (this.activeTab === 'inventario') {
      this.cargarRiesgoInventario();
    } else if (this.activeTab === 'embudo') {
      this.cargarEmbudoComercial();
    } else {
      this.cargarAuditoriaFinanciera();
    }
  }

  cargarRiesgoInventario(): void {
    this.loading = true;
    this.reportesService.getRiesgoInventario(this.diasDeadStock).subscribe({
      next: (data) => {
        this.riesgo = data;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.toastr.error('No se pudo cargar el reporte de riesgo de inventario');
      }
    });
  }

  cargarEmbudoComercial(): void {
    this.loading = true;
    this.reportesService.getEmbudoComercial().subscribe({
      next: (data) => {
        this.embudo = data;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.toastr.error('No se pudo cargar el embudo comercial');
      }
    });
  }

  cargarAuditoriaFinanciera(): void {
    this.loading = true;
    this.reportesService.getAuditoriaFinanciera().subscribe({
      next: (data) => {
        this.auditoria = data;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.toastr.error('No se pudo cargar la auditoría financiera');
      }
    });
  }

  abonar(idVenta: number, saldoActual: number): void {
    const monto = Number(this.abonoMontos[idVenta] || 0);
    if (monto <= 0 || monto > saldoActual + 0.01) {
      this.toastr.warning(`Ingrese un abono válido (máx. S/ ${saldoActual.toFixed(2)})`);
      return;
    }
    this.reportesService.abonarCredito(idVenta, monto).subscribe({
      next: (res) => {
        this.toastr.success(res.message || 'Abono registrado');
        this.abonoMontos[idVenta] = 0;
        this.cargarAuditoriaFinanciera();
      },
      error: () => this.toastr.error('Error al registrar el abono')
    });
  }

  cambiarEstadoSunat(idVenta: number, estado: string): void {
    this.reportesService.actualizarEstadoComprobante(idVenta, estado, estado === 'ACEPTADO' ? 'Regularizado' : 'En revisión').subscribe({
      next: (res) => {
        this.toastr.success(res.message || 'Estado actualizado');
        this.cargarAuditoriaFinanciera();
      },
      error: () => this.toastr.error('Error al actualizar comprobante')
    });
  }

  badgeClass(sem?: string): string {
    if (sem === 'ROJO') return 'semaforo-rojo';
    if (sem === 'AMBAR') return 'semaforo-ambar';
    return 'semaforo-verde';
  }
}
