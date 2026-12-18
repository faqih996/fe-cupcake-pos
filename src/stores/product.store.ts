import { getProducts } from "@/api/products.api";
import type { Product } from "@/types/products";
import { defineStore } from "pinia";

export const useProductStore = defineStore("product", {
  state: () => ({
    items: [] as Product[],
    pagination: {
      current_page: 1,
      last_page: 1,
      per_page: 10,
      total: 0,
      from: 0,
      to: 0,
    },
    page: 1,
    limit: 10,
    search: "",
    productCategoryId: null as number | null,
    loading: false,
  }),

  getters: {
    currentPage: (state) => state.pagination.current_page || 1,
    totalPages: (state) => state.pagination.last_page || 1,
  },

  actions: {
    async fetch() {
      this.loading = true;

      try {
        const res = await getProducts({
          page: this.page,
          search: this.search || undefined,
          limit: this.limit,
          product_category_id: this.productCategoryId ?? undefined,
        });

        this.items = res.data.data.items;
        this.pagination = res.data.data.pagination;
      } catch (error) {
        console.error("Failed to fetch products:", error);
      } finally {
        this.loading = false;
      }
    },

    setPage(page: number) {
      this.page = page;
      this.fetch();
    },

    setLimit(limit: number) {
      this.limit = limit;
      this.page = 1;
      this.fetch();
    },

    setPagination(page: number, limit: number) {
      this.page = page;
      this.limit = limit;
      this.fetch();
    },

    setCategory(categoryId: number | null) {
      this.productCategoryId = categoryId;
      this.page = 1;
      this.fetch();
    },
  },
});
