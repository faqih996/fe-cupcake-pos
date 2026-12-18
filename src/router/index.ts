import AppLayout from "@/layout/AppLayout.vue";
import Login from "@/pages/auth/login.vue";
import Dashboard from "@/pages/dashboard.vue";
import CategoryForm from "@/pages/product-categories/CategoryForm.vue";
import CategoryList from "@/pages/product-categories/CategoryList.vue";
import ProductForm from "@/pages/products/ProductForm.vue";
import ProductList from "@/pages/products/ProductList.vue";
import { useAuthStore } from "@/stores/auth.store";
import { createRouter, createWebHistory } from "vue-router";

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: "/login",
      name: "login",
      component: Login,
      meta: { guest: true },
    },
    {
      path: "/",
      component: AppLayout,
      meta: { requiresAuth: true },
      children: [
        {
          path: "",
          name: "dashboard",
          component: Dashboard,
        },
        {
          path: "/product-categories",
          name: "product-categories",
          component: CategoryList,
        },
        {
          path: "/product-categories/create",
          name: "product-categories-create",
          component: CategoryForm,
        },
        {
          path: "/product-categories/:id/edit",
          name: "product-categories-edit",
          component: CategoryForm,
        },
        {
          path: "/products",
          name: "products",
          component: ProductList,
        },
        {
          path: "/products/create",
          name: "products-create",
          component: ProductForm,
        },
        {
          path: "/products/:id/edit",
          name: "products-edit",
          component: ProductForm,
        },
      ],
    },
  ],
});

router.beforeEach(async (to, from, next) => {
  const auth = useAuthStore();

  if (auth.isAuthenticated && !auth.user) {
    try {
      await auth.fetchUser();
    } catch {
      auth.logout();
      return next("/login");
    }
  }

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return next("/login");
  }

  if (to.meta.guest && auth.isAuthenticated) {
    return next("/");
  }

  next();
});

export default router;
