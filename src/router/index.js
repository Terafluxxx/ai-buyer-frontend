import { createRouter, createWebHistory } from 'vue-router'
import { isLoggedIn } from '../stores/auth'
import PurchasesView from '../views/PurchasesView.vue'
import PurchaseView from '../views/PurchaseView.vue'
import NewPurchaseView from '../views/NewPurchaseView.vue'
import LoginView from '../views/LoginView.vue'
import RegisterView from '../views/RegisterView.vue'
import ProfileView from '../views/ProfileView.vue'
import ProductsView from '../views/ProductsView.vue'
import ProductDetailView from '../views/ProductDetailView.vue'
import InventoryView from '../views/InventoryView.vue'
import SalesView from '../views/SalesView.vue'
import DashboardView from '../views/DashboardView.vue'
import RecommendationsView from '../views/RecommendationsView.vue'

// meta.public = true — страница доступна без входа
const routes = [
  { path: '/', redirect: '/dashboard' },
  { path: '/purchases', component: PurchasesView },
  { path: '/purchases/new', component: NewPurchaseView },
  { path: '/purchases/:id(\\d+)', component: PurchaseView },
  { path: '/dashboard', component: DashboardView },
  { path: '/recommendations', component: RecommendationsView },
  { path: '/login', component: LoginView, meta: { public: true } },
  { path: '/register', component: RegisterView, meta: { public: true } },
  { path: '/profile', component: ProfileView },
  { path: '/products', component: ProductsView },
  { path: '/products/:id', component: ProductDetailView },
  { path: '/inventory', component: InventoryView },
  { path: '/sales', component: SalesView },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

// Перед каждым переходом проверяем авторизацию
router.beforeEach((to) => {
  if (!to.meta.public && !isLoggedIn()) {
    return '/login'
  }
  if (to.meta.public && isLoggedIn()) {
    return '/'
  }
})

export default router
