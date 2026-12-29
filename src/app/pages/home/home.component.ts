import { Component, OnInit, ViewChild, ElementRef, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ProductoService, ProductoFiltros } from '../../services/producto.service';
import { CartService } from '../../services/cart.service';
import { AuthService } from '../../services/auth.service';
import { LaboratorioService } from '../../services/laboratorio.service';
import { PresentacionService } from '../../services/presentacion.service';
import { MarketingService, SugerenciasResponse, ProductoSugerido } from '../../services/marketing.service';
import { Product } from '../../models/product';
import { ToastrService } from 'ngx-toastr';
import { Subject, Subscription, debounceTime, distinctUntilChanged, switchMap, of } from 'rxjs';
import { CartSidebarComponent } from '../cart-sidebar/cart-sidebar';
import { LoginComponent } from '../../auth/login/login.component';
import { RegisterComponent } from '../../auth/register/register.component';
import { OrdersSidebarComponent } from '../orders-sidebar/orders-sidebar';

export interface PromoItem {
  title: string;
  description: string;
  icon: string;
  iconColor: string;
  iconBg: string;
  searchTerm?: string;
  action?: 'search' | 'cotizar';
}

export interface CategoryItem {
  id: string;
  name: string;
  icon: string;
  query: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, CartSidebarComponent, LoginComponent, RegisterComponent, OrdersSidebarComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit, OnDestroy {
  products: Product[] = [];
  currentPage = 1;
  total = 0;
  loading = false;
  quantities: { [key: number]: number } = {};
  addedProducts: Set<number> = new Set();
  itemsPerPage = 20;
  totalPages = 0;

  @ViewChild('productsGrid', { static: false }) productsGrid!: ElementRef;
  @ViewChild('promoReel', { static: false }) promoReel!: ElementRef;
  @ViewChild('ordersSidebar', { static: false }) ordersSidebar!: OrdersSidebarComponent;
  @ViewChild('cartSidebar', { static: false }) cartSidebar!: CartSidebarComponent;
  @ViewChild('productsAnchor', { static: false }) productsAnchor!: ElementRef;

  private autoScrollInterval: any;
  searchQuery: string = '';
  private searchSubject: Subject<string> = new Subject<string>();
  private predictSubject: Subject<string> = new Subject<string>();
  private cartSub?: Subscription;
  isSearching: boolean = false;
  selectedCategory: string = '';

  // Filtros avanzados
  marcas: any[] = [];
  presentaciones: any[] = [];
  selectedMarca: number | null = null;
  selectedPresentacion: number | null = null;
  precioMin: number | null = null;
  precioMax: number | null = null;
  soloConStock: boolean = false;
  sortBy: string = '';

  // Buscador predictivo y Zero-results
  sugerencias: SugerenciasResponse = { marcas: [], productos: [] };
  mostrarSugerencias: boolean = false;
  private ultimoTerminoLog: string = '';

  // Recomendaciones cruzadas ("Otros también llevaron")
  recomendaciones: any[] = [];
  cargandoRecomendaciones: boolean = false;

  showRegisterModal: boolean = false;
  showLoginModal: boolean = false;
  isLoggedIn: boolean = false;
  currentUser: any = null;

  // Promociones y beneficios con paleta armoniosa de librería
  promos: PromoItem[] = [
    { title: 'Envío Gratis', description: 'En compras mayores a S/. 150', icon: 'fas fa-truck', iconColor: '#2563eb', iconBg: '#eff6ff', searchTerm: '' },
    { title: 'Cuadernos y Lapiceros', description: 'Campaña escolar con descuento', icon: 'fas fa-pencil-alt', iconColor: '#ea580c', iconBg: '#fff7ed', searchTerm: 'cuaderno' },
    { title: 'Juguetería y Regalos', description: 'Novedades para todas las edades', icon: 'fas fa-gamepad', iconColor: '#7c3aed', iconBg: '#f5f3ff', searchTerm: 'juguete' },
    { title: 'Delivery Rápido', description: 'En Baños y Huanuco', icon: 'fas fa-bolt', iconColor: '#059669', iconBg: '#ecfdf5', action: 'cotizar' },
    { title: 'Marcas Reconocidas', description: 'Faber-Castell, Artesco, Layconsa', icon: 'fas fa-check-circle', iconColor: '#d97706', iconBg: '#fefce8', searchTerm: 'artesco' },
    { title: 'Cotiza tu Lista', description: 'Envía tu foto por WhatsApp', icon: 'fas fa-file-invoice', iconColor: '#0284c7', iconBg: '#f0f9ff', action: 'cotizar' },
    { title: 'Papelería y Oficina', description: 'Papel bond, archivadores y más', icon: 'fas fa-folder-open', iconColor: '#0891b2', iconBg: '#ecfeff', searchTerm: 'papel' }
  ];

  // 6 Tarjetas de acceso rápido por categoría
  categories: CategoryItem[] = [
    { id: 'cuadernos', name: 'Cuadernos y Libretas', icon: 'fas fa-book', query: 'cuaderno' },
    { id: 'escritura', name: 'Escritura y Arte', icon: 'fas fa-pen-nib', query: 'bolígrafo' },
    { id: 'mochilas', name: 'Mochilas y Cartucheras', icon: 'fas fa-briefcase', query: 'mochila' },
    { id: 'oficina', name: 'Oficina y Papelería', icon: 'fas fa-paste', query: 'papel' },
    { id: 'jugueteria', name: 'Juguetería y Regalos', icon: 'fas fa-puzzle-piece', query: 'juguete' },
    { id: 'arte', name: 'Pintura y Manualidades', icon: 'fas fa-palette', query: 'témpera' }
  ];

  // Búsquedas populares / inteligentes
  popularSearches: string[] = [
    'Faber-Castell',
    'Artesco',
    'Cuadernos Stanford',
    'Papel Bond A4',
    'Témperas',
    'Plumones',
    'Acuarelas',
    'Mochilas'
  ];

  constructor(
    private productoService: ProductoService,
    private cartService: CartService,
    private toastr: ToastrService,
    private authService: AuthService,
    private laboratorioService: LaboratorioService,
    private presentacionService: PresentacionService,
    private marketingService: MarketingService
  ) { }

  ngOnInit(): void {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      this.isLoggedIn = !!user && !this.authService.isTokenExpired();
    });
    this.cargarCatalogosFiltros();
    this.loadProducts();
    this.startAutoScroll();
    this.setupSearchListener();
    this.setupPredictiveSearch();
    this.cargarRecomendaciones();
    this.cartSub = this.cartService.cart$.subscribe(() => {
      this.cargarRecomendaciones();
    });
  }

  ngOnDestroy(): void {
    this.stopAutoScroll();
    this.searchSubject.unsubscribe();
    this.predictSubject.unsubscribe();
    this.cartSub?.unsubscribe();
  }

  cargarCatalogosFiltros(): void {
    this.laboratorioService.List(1, 100).subscribe({
      next: (res: any) => {
        this.marcas = res?.list || [];
      },
      error: () => { this.marcas = []; }
    });
    this.presentacionService.List(1, 100).subscribe({
      next: (res: any) => {
        this.presentaciones = res?.list || [];
      },
      error: () => { this.presentaciones = []; }
    });
  }

  setupPredictiveSearch(): void {
    this.predictSubject.pipe(
      debounceTime(200),
      distinctUntilChanged(),
      switchMap((term: string) => {
        const clean = (term || '').trim();
        if (clean.length < 2) {
          return of({ marcas: [], productos: [] });
        }
        return this.marketingService.obtenerSugerencias(clean);
      })
    ).subscribe((res) => {
      this.sugerencias = res || { marcas: [], productos: [] };
      this.mostrarSugerencias =
        (this.searchQuery || '').trim().length >= 2 &&
        (this.sugerencias.marcas.length > 0 || this.sugerencias.productos.length > 0);
    });
  }

  setupSearchListener(): void {
    this.searchSubject.pipe(
      debounceTime(350),
      distinctUntilChanged()
    ).subscribe((query: string) => {
      this.searchProducts(query);
    });
  }

  tieneFiltrosActivos(): boolean {
    return !!(
      (this.searchQuery && this.searchQuery.trim().length > 0) ||
      this.selectedMarca ||
      this.selectedPresentacion ||
      (this.precioMin !== null && this.precioMin !== undefined) ||
      (this.precioMax !== null && this.precioMax !== undefined) ||
      this.soloConStock ||
      (this.sortBy && this.sortBy.length > 0)
    );
  }

  searchProducts(query: string): void {
    this.currentPage = 1;
    this.aplicarFiltros(true);
  }

  aplicarFiltros(resetPage: boolean = true): void {
    if (resetPage) {
      this.currentPage = 1;
    }

    if (!this.tieneFiltrosActivos()) {
      this.isSearching = false;
      this.selectedCategory = '';
      this.loadProducts();
      return;
    }

    this.isSearching = true;
    this.loading = true;

    const filtros: ProductoFiltros = {
      page: this.currentPage,
      xpage: this.itemsPerPage,
      search: this.searchQuery?.trim() || undefined,
      idLaboratorio: this.selectedMarca || undefined,
      idPresentacion: this.selectedPresentacion || undefined,
      precioMin: this.precioMin ?? undefined,
      precioMax: this.precioMax ?? undefined,
      soloConStock: this.soloConStock || undefined,
      sortBy: this.sortBy || undefined
    };

    this.productoService.getProductosFiltrados(filtros).subscribe({
      next: (data: any) => {
        this.products = data.list || [];
        this.total = data.total || 0;
        this.totalPages = Math.ceil(this.total / this.itemsPerPage);
        this.loading = false;

        const termino = (this.searchQuery || '').trim();
        if (termino.length >= 2) {
          const claveLog = `${termino.toLowerCase()}|${this.total}|${this.selectedMarca || ''}|${this.selectedPresentacion || ''}`;
          if (claveLog !== this.ultimoTerminoLog) {
            this.ultimoTerminoLog = claveLog;
            this.marketingService.registrarBusqueda({
              termino,
              filtrosJson: JSON.stringify({
                idLaboratorio: this.selectedMarca,
                idPresentacion: this.selectedPresentacion,
                precioMin: this.precioMin,
                precioMax: this.precioMax,
                soloConStock: this.soloConStock,
                sortBy: this.sortBy
              }),
              resultadosCount: this.total,
              origen: 'home'
            });
          }
        }
      },
      error: (error) => {
        console.error('Error searching/filtering products:', error);
        this.loading = false;
      }
    });
  }

  cargarRecomendaciones(): void {
    const cartItems = this.cartService.getCartItems();
    const productIds = cartItems.map(item => item.product.idproducto);
    this.cargandoRecomendaciones = true;
    this.marketingService.obtenerRecomendaciones(productIds, 6).subscribe({
      next: (list) => {
        const cartSet = new Set(productIds);
        this.recomendaciones = (list || []).filter(p => !!p.idproducto && !cartSet.has(p.idproducto));
        this.cargandoRecomendaciones = false;
      },
      error: () => {
        this.recomendaciones = [];
        this.cargandoRecomendaciones = false;
      }
    });
  }

  loadProducts(): void {
    if (this.loading) return;
    this.loading = true;
    this.productoService.getProductos(this.currentPage, this.itemsPerPage).subscribe({
      next: (data: any) => {
        if (this.currentPage === 1) {
          this.products = data.list || [];
        } else {
          this.products = [...this.products, ...(data.list || [])];
        }
        this.total = data.total || 0;
        this.totalPages = Math.ceil(this.total / this.itemsPerPage);
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading products:', error);
        this.loading = false;
      }
    });
  }

  previousPage(event: Event): void {
    event.preventDefault();
    if (this.currentPage > 1) {
      this.currentPage--;
      this.products = [];
      if (this.tieneFiltrosActivos()) {
        this.aplicarFiltros(false);
      } else {
        this.loadProducts();
      }
      this.scrollToProducts();
    }
  }

  nextPage(event: Event): void {
    event.preventDefault();
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.products = [];
      if (this.tieneFiltrosActivos()) {
        this.aplicarFiltros(false);
      } else {
        this.loadProducts();
      }
      this.scrollToProducts();
    }
  }

  scrollReelLeft(): void {
    if (this.promoReel) {
      this.promoReel.nativeElement.scrollBy({ left: -320, behavior: 'smooth' });
      this.resetAutoScroll();
    }
  }

  scrollReelRight(): void {
    if (this.promoReel) {
      this.promoReel.nativeElement.scrollBy({ left: 320, behavior: 'smooth' });
      this.resetAutoScroll();
    }
  }

  resetAutoScroll(): void {
    this.stopAutoScroll();
    this.startAutoScroll();
  }

  onSearch(): void {
    this.predictSubject.next(this.searchQuery);
    this.searchSubject.next(this.searchQuery);
  }

  onSearchFocus(): void {
    if ((this.searchQuery || '').trim().length >= 2 &&
        (this.sugerencias.marcas.length > 0 || this.sugerencias.productos.length > 0)) {
      this.mostrarSugerencias = true;
    }
  }

  ocultarSugerenciasConRetraso(): void {
    setTimeout(() => {
      this.mostrarSugerencias = false;
    }, 200);
  }

  seleccionarMarcaSugerida(marcaNombre: string): void {
    this.searchQuery = marcaNombre;
    this.mostrarSugerencias = false;
    this.aplicarFiltros(true);
    this.scrollToProducts();
  }

  seleccionarProductoSugerido(prod: ProductoSugerido): void {
    this.searchQuery = prod.nombre;
    this.mostrarSugerencias = false;
    this.aplicarFiltros(true);
    this.scrollToProducts();
  }

  clearSearch(): void {
    this.searchQuery = '';
    this.selectedCategory = '';
    this.selectedMarca = null;
    this.selectedPresentacion = null;
    this.precioMin = null;
    this.precioMax = null;
    this.soloConStock = false;
    this.sortBy = '';
    this.isSearching = false;
    this.mostrarSugerencias = false;
    this.sugerencias = { marcas: [], productos: [] };
    this.currentPage = 1;
    this.loadProducts();
  }

  onSearchTag(tag: string): void {
    this.searchQuery = tag;
    this.selectedCategory = '';
    this.onSearch();
    this.scrollToProducts();
  }

  selectCategory(category: CategoryItem): void {
    if (this.selectedCategory === category.id) {
      this.clearSearch();
    } else {
      this.selectedCategory = category.id;
      this.searchQuery = category.query;
      this.onSearch();
      this.scrollToProducts();
    }
  }

  onPromoClick(promo: PromoItem): void {
    if (promo.action === 'cotizar') {
      this.cotizarListaEscolar();
    } else if (promo.searchTerm) {
      this.onSearchTag(promo.searchTerm);
    }
  }

  cotizarListaEscolar(): void {
    const text = encodeURIComponent('¡Hola Libreria Mathias! Deseo cotizar mi lista escolar por favor.');
    window.open(`https://wa.me/51926424814?text=${text}`, '_blank');
  }

  openWhatsApp(): void {
    window.open('https://wa.me/51926424814', '_blank');
  }

  scrollToProducts(): void {
    if (this.productsAnchor) {
      this.productsAnchor.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  startAutoScroll(): void {
    this.autoScrollInterval = setInterval(() => {
      if (this.promoReel) {
        const reel = this.promoReel.nativeElement;
        const maxScrollLeft = reel.scrollWidth - reel.clientWidth;

        if (reel.scrollLeft >= maxScrollLeft - 10) {
          reel.scrollTo({ left: 0, behavior: 'smooth' });
        } else {
          reel.scrollBy({ left: 320, behavior: 'smooth' });
        }
      }
    }, 4000);
  }

  stopAutoScroll(): void {
    if (this.autoScrollInterval) {
      clearInterval(this.autoScrollInterval);
    }
  }

  getProductImage(product: Product, index: number): string {
    const nombre = product.imagen_path;
    if (nombre && index >= 0) {
      return '/assets/img/imagenes/' + nombre;
    }
    return '/assets/img/imagenes/default.png';
  }

  getQuantity(productId: number): number {
    if (this.addedProducts.has(productId)) {
      const item = this.cartService.getCartItems().find(item => item.product.idproducto === productId);
      return item ? item.quantity : 1;
    }
    return this.quantities[productId] || 1;
  }

  updateQuantity(productId: number, value: string): void {
    const qty = parseInt(value, 10);
    if (qty > 0) {
      if (this.addedProducts.has(productId)) {
        this.cartService.updateQuantity(productId, qty);
      } else {
        this.quantities[productId] = qty;
      }
    }
  }

  incrementQuantity(productId: number): void {
    const currentQty = this.getQuantity(productId);
    const newQty = currentQty + 1;
    if (this.addedProducts.has(productId)) {
      this.cartService.updateQuantity(productId, newQty);
    } else {
      this.quantities[productId] = newQty;
    }
  }

  decrementQuantity(productId: number): void {
    const currentQty = this.getQuantity(productId);
    if (currentQty > 1) {
      const newQty = currentQty - 1;
      if (this.addedProducts.has(productId)) {
        this.cartService.updateQuantity(productId, newQty);
      } else {
        this.quantities[productId] = newQty;
      }
    }
  }

  addToCart(product: Product): void {
    const quantity = this.getQuantity(product.idproducto);
    for (let i = 0; i < quantity; i++) {
      this.cartService.addToCart(product);
    }
    this.toastr.success(`${quantity} ${product.nombre} agregado(s) al carrito`);
    this.addedProducts.add(product.idproducto);
    this.quantities[product.idproducto] = 1;
  }

  getCartItemCount(): number {
    return this.cartService.getCartItems().reduce((total, item) => total + item.quantity, 0);
  }

  openCart(): void {
    if (this.cartSidebar) {
      this.cartSidebar.openCart();
    }
  }

  openLoginModal(): void {
    this.showLoginModal = true;
  }

  openRegisterModal(): void {
    this.showRegisterModal = true;
  }

  openOrdersSidebar(): void {
    if (this.ordersSidebar) {
      this.ordersSidebar.openOrders();
    }
  }
}
