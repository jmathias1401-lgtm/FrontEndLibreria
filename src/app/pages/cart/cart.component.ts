import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CartService } from '../../services/cart.service';
import { MarketingService, CalculoEnvioResponse, StockEstado, ZonaEnvio } from '../../services/marketing.service';
import { CartItem } from '../../models/cart-item';
import { ToastrService } from 'ngx-toastr';
import { Router } from '@angular/router';
import { Estado } from '../../models/estado';
import { EstadoService } from '../../services/estado.service';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './cart.component.html',
  styleUrl: './cart.component.css'
})
export class CartComponent implements OnInit, OnDestroy {
  cartItems: CartItem[] = [];
  total: number = 0;
  estados: Estado[] = [];
  selectedEstado: number | null = null;

  stockEstados: { [id: number]: StockEstado } = {};
  recomendaciones: any[] = [];
  zonasEnvio: ZonaEnvio[] = [];
  destinoQuery: string = '10655';
  calculoEnvio: CalculoEnvioResponse | null = null;
  private cartSub?: Subscription;

  constructor(
    private cartService: CartService,
    private marketingService: MarketingService,
    private toastr: ToastrService,
    private router: Router,
    private estadoService: EstadoService
  ) {}

  ngOnInit(): void {
    this.marketingService.listarZonasEnvio().subscribe(z => {
      this.zonasEnvio = z || [];
    });
    this.cartSub = this.cartService.cart$.subscribe(items => {
      this.cartItems = items;
      this.total = this.cartService.getTotal();
      if (this.cartItems.length > 0) {
        this.refrescarMarketing();
      } else {
        this.stockEstados = {};
        this.recomendaciones = [];
        this.calculoEnvio = null;
      }
    });
    this.loadEstados();
  }

  ngOnDestroy(): void {
    this.cartSub?.unsubscribe();
  }

  refrescarMarketing(): void {
    const ids = this.cartItems.map(i => i.product.idproducto);
    this.marketingService.verificarStockProductos(ids).subscribe(list => {
      const map: { [id: number]: StockEstado } = {};
      (list || []).forEach(s => { map[s.idproducto] = s; });
      this.stockEstados = map;
    });
    this.marketingService.obtenerRecomendaciones(ids, 4).subscribe(recs => {
      const cartSet = new Set(ids);
      this.recomendaciones = (recs || []).filter(p => !!p.idproducto && !cartSet.has(p.idproducto));
    });
    this.calcularEnvio(false);
  }

  calcularEnvio(registrar: boolean = true): void {
    this.marketingService.calcularTrackingEntrega(this.destinoQuery, this.total, registrar).subscribe({
      next: (resp) => { this.calculoEnvio = resp; },
      error: () => {}
    });
  }

  agregarRecomendado(prod: any): void {
    this.cartService.addToCart(prod);
    this.toastr.success(`${prod.nombre} agregado al carrito`);
  }

  getTotalConEnvio(): number {
    return this.total + (this.calculoEnvio ? this.calculoEnvio.costoEnvio : 0);
  }

  loadEstados(): void {
    this.estadoService.List().subscribe(response => {
      this.estados = response.list;
      const pedidoEstado = this.estados.find(estado => estado.estado.toUpperCase() === 'PEDIDO');
      if (pedidoEstado) {
        this.selectedEstado = pedidoEstado.idestado;
      }
    });
  }

  updateQuantity(productId: number, quantityStr: string): void {
    const quantity = parseInt(quantityStr, 10);
    if (quantity > 0) {
      this.cartService.updateQuantity(productId, quantity);
    } else {
      this.removeItem(productId);
    }
  }

  incrementQuantity(productId: number): void {
    const item = this.cartItems.find(item => item.product.idproducto === productId);
    if (item) {
      this.updateQuantity(productId, (item.quantity + 1).toString());
    }
  }

  decrementQuantity(productId: number): void {
    const item = this.cartItems.find(item => item.product.idproducto === productId);
    if (item && item.quantity > 1) {
      this.updateQuantity(productId, (item.quantity - 1).toString());
    }
  }

  removeItem(productId: number): void {
    this.cartService.removeFromCart(productId);
  }

  checkout(): void {
    
    if (this.selectedEstado === null) {
      this.toastr.warning('Por favor, seleccione un estado para el pedido.');
      return;
    }
    // Navegar al formulario de cliente para registrar y luego crear el pedido
    this.router.navigate(['/client-form'], { state: { estado: this.selectedEstado } });
  }
}