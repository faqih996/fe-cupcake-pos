<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import axios from "axios";
import { Chart as ChartJS, registerables } from "chart.js";

import Chart from "primevue/chart";
import Tag from "primevue/tag";

ChartJS.register(...registerables);

// Types
interface RevenueChart {
  date: string;
  revenue: number;
}

interface Product {
  id: number;
  name: string;
  image: string;
  price: string;
  stock: number;
  total_sold?: number;
  total_revenue?: number;
}

interface DashboardStatistics {
  today_revenue: number;
  today_transaction: number;
  monthly_revenue: number;
  revenue_chart: RevenueChart[];
  product_sold: number;
  best_selling_product: Product[];
  low_stock_alert: Product[];
}

// State
const loading = ref(false);
const error = ref("");

const statistics = ref<DashboardStatistics>({
  today_revenue: 0,
  today_transaction: 0,
  monthly_revenue: 0,
  revenue_chart: [],
  product_sold: 0,
  best_selling_product: [],
  low_stock_alert: [],
});

// API Configuration
const API_URL = import.meta.env.VITE_API_URL;

const fetchDashboardStatistics = async () => {
  loading.value = true;
  error.value = "";

  try {
    const token = localStorage.getItem("token");

    const response = await axios.get(`${API_URL}/dashboard/statistics`, {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    if (response.data.status) {
      statistics.value = response.data.data;
    }
  } catch (err) {
    console.error("Dashboard error:", err);
    error.value = "Failed to load dashboard statistics.";
  } finally {
    loading.value = false;
  }
};

// Helpers
const formatCurrency = (value: number | string) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value));
};

const formatDate = (date: string) => {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
    day: "2-digit",
    month: "short",
  });
};

const currentMonth = computed(() =>
  new Date().toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  }),
);

// Chart
const chartData = computed(() => ({
  labels: statistics.value.revenue_chart.map((item) => formatDate(item.date)),
  datasets: [
    {
      label: "Revenue",
      data: statistics.value.revenue_chart.map((item) => item.revenue),
      borderColor: "#10b981",
      backgroundColor: "rgba(16, 185, 129, 0.10)",
      borderWidth: 2,
      fill: true,
      tension: 0.4,
      pointRadius: 3,
      pointHoverRadius: 6,
      pointBackgroundColor: "#10b981",
    },
  ],
}));

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: {
    intersect: false,
    mode: "index" as const,
  },
  plugins: {
    legend: {
      display: false,
    },
    tooltip: {
      callbacks: {
        label: (context: any) => ` Revenue: ${formatCurrency(context.raw)}`,
      },
    },
  },
  scales: {
    x: {
      grid: {
        display: false,
      },
      ticks: {
        color: "#94a3b8",
        maxTicksLimit: 10,
      },
      border: {
        display: false,
      },
    },
    y: {
      beginAtZero: true,
      grid: {
        color: "#f1f5f9",
      },
      ticks: {
        color: "#94a3b8",
        callback: (value: string | number) => {
          const amount = Number(value);

          if (amount >= 1000000) {
            return `Rp ${(amount / 1000000).toFixed(1)}M`;
          }

          if (amount >= 1000) {
            return `Rp ${(amount / 1000).toFixed(0)}K`;
          }

          return `Rp ${amount}`;
        },
      },
      border: {
        display: false,
        dash: [4, 4],
      },
    },
  },
};

onMounted(() => {
  fetchDashboardStatistics();
});
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div
      class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <h1 class="text-2xl font-bold text-surface-900">Dashboard</h1>
        <p class="text-sm text-surface-500">
          Overview of your cafe performance and statistics.
        </p>
      </div>

      <div class="flex items-center gap-2 text-sm text-surface-500">
        <i class="pi pi-calendar"></i>
        {{ currentMonth }}
      </div>
    </div>

    <!-- Error -->
    <div
      v-if="error"
      class="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600"
    >
      <div class="flex items-center gap-2">
        <i class="pi pi-exclamation-circle"></i>
        {{ error }}
      </div>

      <button
        class="font-semibold hover:underline"
        @click="fetchDashboardStatistics"
      >
        Retry
      </button>
    </div>

    <!-- Statistics Cards -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <!-- Today's Revenue -->
      <div class="rounded-xl border border-surface-200 bg-white p-5 shadow-sm">
        <div class="flex items-center justify-between">
          <div
            class="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"
          >
            <i class="pi pi-wallet text-xl"></i>
          </div>

          <span class="text-xs font-medium text-surface-400"> TODAY </span>
        </div>

        <div class="mt-4">
          <p class="text-sm text-surface-500">Today's Revenue</p>

          <h2 v-if="!loading" class="mt-1 text-2xl font-bold text-surface-900">
            {{ formatCurrency(statistics.today_revenue) }}
          </h2>
          <div
            v-else
            class="mt-2 h-8 w-36 animate-pulse rounded bg-surface-100"
          ></div>
        </div>
      </div>

      <!-- Transactions -->
      <div class="rounded-xl border border-surface-200 bg-white p-5 shadow-sm">
        <div class="flex items-center justify-between">
          <div
            class="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600"
          >
            <i class="pi pi-receipt text-xl"></i>
          </div>

          <span class="text-xs font-medium text-surface-400"> TODAY </span>
        </div>

        <div class="mt-4">
          <p class="text-sm text-surface-500">Today's Transactions</p>

          <h2 v-if="!loading" class="mt-1 text-2xl font-bold text-surface-900">
            {{ statistics.today_transaction }}
          </h2>
          <div
            v-else
            class="mt-2 h-8 w-20 animate-pulse rounded bg-surface-100"
          ></div>
        </div>
      </div>

      <!-- Monthly Revenue -->
      <div class="rounded-xl border border-surface-200 bg-white p-5 shadow-sm">
        <div class="flex items-center justify-between">
          <div
            class="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-purple-600"
          >
            <i class="pi pi-chart-line text-xl"></i>
          </div>

          <span class="text-xs font-medium text-surface-400"> THIS MONTH </span>
        </div>

        <div class="mt-4">
          <p class="text-sm text-surface-500">Monthly Revenue</p>

          <h2 v-if="!loading" class="mt-1 text-2xl font-bold text-surface-900">
            {{ formatCurrency(statistics.monthly_revenue) }}
          </h2>
          <div
            v-else
            class="mt-2 h-8 w-36 animate-pulse rounded bg-surface-100"
          ></div>
        </div>
      </div>

      <!-- Products Sold -->
      <div class="rounded-xl border border-surface-200 bg-white p-5 shadow-sm">
        <div class="flex items-center justify-between">
          <div
            class="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-orange-600"
          >
            <i class="pi pi-shopping-bag text-xl"></i>
          </div>

          <span class="text-xs font-medium text-surface-400">
            TOTAL ITEMS
          </span>
        </div>

        <div class="mt-4">
          <p class="text-sm text-surface-500">Products Sold</p>

          <h2 v-if="!loading" class="mt-1 text-2xl font-bold text-surface-900">
            {{ statistics.product_sold }}
          </h2>
          <div
            v-else
            class="mt-2 h-8 w-20 animate-pulse rounded bg-surface-100"
          ></div>
        </div>
      </div>
    </div>

    <!-- Revenue Chart -->
    <div class="rounded-xl border border-surface-200 bg-white p-5 shadow-sm">
      <div
        class="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h2 class="text-lg font-semibold text-surface-900">
            Revenue Overview
          </h2>
          <p class="text-sm text-surface-500">
            Daily revenue performance for {{ currentMonth }}.
          </p>
        </div>

        <div class="flex items-center gap-2 text-sm text-emerald-600">
          <span class="h-2.5 w-2.5 rounded-full bg-emerald-500"></span>
          Revenue
        </div>
      </div>

      <div
        v-if="loading"
        class="h-[300px] animate-pulse rounded-lg bg-surface-50"
      ></div>

      <div v-else-if="statistics.revenue_chart.length" class="h-[300px] w-full">
        <Chart
          type="line"
          :data="chartData"
          :options="chartOptions"
          class="h-full w-full"
        />
      </div>

      <div
        v-else
        class="flex h-[300px] items-center justify-center text-sm text-surface-400"
      >
        No revenue data available.
      </div>
    </div>

    <!-- Products Section -->
    <div class="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <!-- Best Selling Products -->
      <div class="rounded-xl border border-surface-200 bg-white p-5 shadow-sm">
        <div class="mb-5 flex items-center justify-between">
          <div>
            <h2 class="text-lg font-semibold text-surface-900">
              Best Selling Products
            </h2>
            <p class="text-sm text-surface-500">
              Top products by quantity sold.
            </p>
          </div>

          <div
            class="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"
          >
            <i class="pi pi-trophy text-lg"></i>
          </div>
        </div>

        <div v-if="loading" class="space-y-4">
          <div
            v-for="i in 3"
            :key="i"
            class="h-16 animate-pulse rounded-lg bg-surface-50"
          ></div>
        </div>

        <div
          v-else-if="statistics.best_selling_product.length"
          class="space-y-4"
        >
          <div
            v-for="(product, index) in statistics.best_selling_product"
            :key="product.id"
            class="flex items-center gap-3 border-b border-surface-100 pb-4 last:border-0 last:pb-0"
          >
            <div
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-100 text-xs font-semibold text-surface-600"
            >
              {{ index + 1 }}
            </div>

            <img
              :src="product.image"
              :alt="product.name"
              class="h-14 w-14 shrink-0 rounded-lg border border-surface-100 object-cover"
            />

            <div class="min-w-0 flex-1">
              <h3 class="truncate text-sm font-semibold text-surface-900">
                {{ product.name }}
              </h3>

              <p class="mt-1 text-xs text-surface-500">
                {{ product.total_sold }} items sold
              </p>
            </div>

            <div class="text-right">
              <p class="text-sm font-semibold text-emerald-600">
                {{ formatCurrency(product.total_revenue || 0) }}
              </p>
              <p class="mt-1 text-xs text-surface-400">
                {{ formatCurrency(product.price) }} / item
              </p>
            </div>
          </div>
        </div>

        <div v-else class="py-10 text-center text-sm text-surface-400">
          No product sales available.
        </div>
      </div>

      <!-- Low Stock Alert -->
      <div class="rounded-xl border border-surface-200 bg-white p-5 shadow-sm">
        <div class="mb-5 flex items-center justify-between">
          <div>
            <h2 class="text-lg font-semibold text-surface-900">
              Low Stock Alert
            </h2>
            <p class="text-sm text-surface-500">
              Products that need restocking.
            </p>
          </div>

          <div
            class="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-500"
          >
            <i class="pi pi-exclamation-triangle text-lg"></i>
          </div>
        </div>

        <div v-if="loading" class="space-y-4">
          <div
            v-for="i in 3"
            :key="i"
            class="h-16 animate-pulse rounded-lg bg-surface-50"
          ></div>
        </div>

        <div v-else-if="statistics.low_stock_alert.length" class="space-y-4">
          <div
            v-for="product in statistics.low_stock_alert"
            :key="product.id"
            class="flex items-center gap-3 border-b border-surface-100 pb-4 last:border-0 last:pb-0"
          >
            <img
              :src="product.image"
              :alt="product.name"
              class="h-14 w-14 shrink-0 rounded-lg border border-surface-100 object-cover"
            />

            <div class="min-w-0 flex-1">
              <h3 class="truncate text-sm font-semibold text-surface-900">
                {{ product.name }}
              </h3>

              <p class="mt-1 text-xs text-surface-500">
                {{ formatCurrency(product.price) }}
              </p>
            </div>

            <Tag
              :value="
                product.stock === 0 ? 'Out of Stock' : `${product.stock} left`
              "
              :severity="product.stock === 0 ? 'danger' : 'warn'"
            />
          </div>
        </div>

        <div
          v-else
          class="flex flex-col items-center justify-center py-10 text-center"
        >
          <i class="pi pi-check-circle mb-2 text-3xl text-emerald-500"></i>
          <p class="text-sm font-medium text-surface-700">
            All products are in stock!
          </p>
          <p class="mt-1 text-xs text-surface-400">
            No low stock products found.
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
