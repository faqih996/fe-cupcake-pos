import { getTransactions } from "@/api/transactions.api";
import type { Transaction } from "@/types/transactions";
import { defineStore } from "pinia";

export const useTransactionStore = defineStore("transaction", {
  state: () => ({
    items: [] as Transaction[],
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
        const res = await getTransactions({
          page: this.page,
          search: this.search || undefined,
          limit: this.limit,
        });

        this.items = res.data.data.items;
        this.pagination = res.data.data.pagination;
      } catch (error) {
        console.error("Failed to fetch transactions:", error);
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
  },
});
