import { Component, OnInit, OnDestroy, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CartService } from '../../services/cart.service';
import { MarketingService, CalculoEnvioResponse, StockEstado, ZonaEnvio } from '../../services/marketing.service';
import { CartItem } from '../../models/cart-item';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-cart-sidebar',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './cart-sidebar.html',
  styleUrl: './cart-sidebar.css'
})
export class CartSidebarComponent implements OnInit, OnDestroy {
  cartItems: CartItem[] = [];
  total: number = 0;
  isOpen: boolean = false;
  @Output() openLoginModal: EventEmitter<void> = new EventEmitter<void>();
  @Output() openRegisterModal: EventEmitter<void> = new EventEmitter<void>();

  stockEstados: { [id: number]: StockEstado } = {};
  recomendaciones: any[] = [];
  zonasEnvio: ZonaEnvio[] = [];
  destinoQuery: string = '10655';
  calculoEnvio: CalculoEnvioResponse | null = null;
  private cartSub?: Subscription;

  constructor(
    private cartService: CartService,
    private marketingService: MarketingService,
    private router: Router,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.marketingService.listarZonasEnvio().subscribe(zonas => {
      this.zonasEnvio = zonas || [];
    });

    this.cartSub = this.cartService.cart$.subscribe(items => {
      this.cartItems = items;
      this.total = this.cartService.getTotal();
      if (this.cartItems.length > 0) {
        this.refrescarDatosMarketing();
      } else {
        this.stockEstados = {};
        this.recomendaciones = [];
        this.calculoEnvio = null;
      }
    });
  }

  ngOnDestroy(): void {
    this.cartSub?.unsubscribe();
  }

  openCart(): void {
    this.isOpen = true;
    if (this.cartItems.length > 0) {
      this.refrescarDatosMarketing();
    }
  }

  refrescarDatosMarketing(): void {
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

  closeCart(): void {
    this.isOpen = false;
  }

  removeFromCart(productId: number): void {
    this.cartService.removeFromCart(productId);
    this.toastr.info('Producto eliminado del carrito');
  }

  updateQuantity(productId: number, quantity: number): void {
    if (quantity > 0) {
      this.cartService.updateQuantity(productId, quantity);
    }
  }

  incrementQuantity(productId: number): void {
    const item = this.cartItems.find(item => item.product.idproducto === productId);
    if (item) {
      this.cartService.updateQuantity(productId, item.quantity + 1);
    }
  }

  decrementQuantity(productId: number): void {
    const item = this.cartItems.find(item => item.product.idproducto === productId);
    if (item && item.quantity > 1) {
      this.cartService.updateQuantity(productId, item.quantity - 1);
    }
  }

  checkoutViaWhatsApp(): void {
    if (this.cartItems.length === 0) {
      this.toastr.warning('El carrito está vacío');
      return;
    }

    let message = 'Hola! Quiero realizar el siguiente pedido:\n\n';
    this.cartItems.forEach((item, index) => {
      message += `${index + 1}. ${item.product.nombre} - ${item.product.presentacion?.nombrepresentacion || ''}\n`;
      message += `   Cantidad: ${item.quantity} - S/. ${item.subtotal.toFixed(2)}\n\n`;
    });
    message += `Subtotal: S/. ${this.total.toFixed(2)}\n`;
    if (this.calculoEnvio) {
      const envioLabel = this.calculoEnvio.envioGratis ? 'GRATIS' : `S/. ${this.calculoEnvio.costoEnvio.toFixed(2)}`;
      message += `Destino: ${this.calculoEnvio.ciudad} (${this.calculoEnvio.codigoPostal})\n`;
      message += `Envío: ${envioLabel} (${this.calculoEnvio.etiquetaTiempo})\n`;
    }
    message += `*Total: S/. ${this.getTotalConEnvio().toFixed(2)}*`;

    const encodedMessage = encodeURIComponent(message);
    window.open(`https://wa.me/51926424814?text=${encodedMessage}`, '_blank');
  }

  goToLogin(): void {
    this.closeCart();
    this.openLoginModal.emit();
  }

  goToRegister(): void {
    this.closeCart();
    this.openRegisterModal.emit();
  }

  getCartItemCount(): number {
    return this.cartItems.reduce((total, item) => total + item.quantity, 0);
  }
}
