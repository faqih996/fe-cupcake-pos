<script setup lang="ts">
import { getTransaction } from "@/api/transactions.api";
import type { Transaction, TransactionItem } from "@/types/transactions";
import {
  formatDate,
  formatPrice,
  getTransactionTax,
  getTransactionTotal,
} from "@/utils/transaction";
import { Button, Column, DataTable, ProgressSpinner, useToast } from "primevue";
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";

const route = useRoute();
const toast = useToast();

const loading = ref(false);
const transaction = ref<Transaction | null>(null);

const transactionId = computed<number>(() => Number(route.params.id));

const getItemQuantity = (item: TransactionItem) => {
  return item.quantity ?? item.qty ?? 0;
};

const getItemPrice = (item: TransactionItem) => {
  return item.price ?? item.product?.price ?? 0;
};

const getItemSubtotal = (item: TransactionItem) => {
  if (item.subtotal !== undefined && item.subtotal !== null) {
    return item.subtotal;
  }
  if (item.total !== undefined && item.total !== null) {
    return item.total;
  }
  return Number(getItemPrice(item)) * Number(getItemQuantity(item));
};

onMounted(async () => {
  loading.value = true;

  try {
    const res = await getTransaction(transactionId.value);
    transaction.value = res.data.data;
  } catch (error) {
    toast.add({
      severity: "error",
      summary: "Error",
      detail: "Failed to fetch transaction detail",
      life: 3000,
    });
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="min-h-screen bg-surface-50 font-sans text-surface-900">
    <div class="flex justify-between items-center mb-8">
      <div>
        <h1 class="text-2xl font-bold text-surface-900 mb-1">
          Transaction Detail
        </h1>

        <p class="text-surface-500 text-sm">
          {{ transaction?.code ?? "View transaction details and items" }}
        </p>
      </div>

      <Button asChild v-slot="slotProps">
        <RouterLink :to="{ name: 'transactions' }" :class="slotProps.class">
          <i class="pi pi-arrow-left" />
          Back
        </RouterLink>
      </Button>
    </div>

    <div
      v-if="loading"
      class="bg-white rounded-2xl border border-surface-200 p-12 flex justify-center"
    >
      <ProgressSpinner />
    </div>

    <div v-else-if="transaction" class="flex flex-col gap-6">
      <div
        class="bg-white rounded-2xl border border-surface-200 p-6 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-6"
      >
        <div class="flex flex-col gap-3">
          <h2
            class="text-sm font-semibold uppercase tracking-wider text-surface-500"
          >
            Transaction Info
          </h2>
          <div class="flex flex-col gap-2 text-sm">
            <div class="flex justify-between md:justify-start md:gap-4">
              <span class="text-surface-500 w-28">Code</span>
              <span class="font-semibold text-surface-900">
                {{ transaction.code }}
              </span>
            </div>
            <div class="flex justify-between md:justify-start md:gap-4">
              <span class="text-surface-500 w-28">Date</span>
              <span class="text-surface-900">
                {{ formatDate(transaction.created_at) }}
              </span>
            </div>
          </div>
        </div>

        <div class="flex flex-col gap-3">
          <h2
            class="text-sm font-semibold uppercase tracking-wider text-surface-500"
          >
            Customer Info
          </h2>
          <div class="flex flex-col gap-2 text-sm">
            <div class="flex justify-between md:justify-start md:gap-4">
              <span class="text-surface-500 w-28">Name</span>
              <span class="font-semibold text-surface-900">
                {{ transaction.customer?.name ?? "-" }}
              </span>
            </div>
            <div class="flex justify-between md:justify-start md:gap-4">
              <span class="text-surface-500 w-28">Phone</span>
              <span class="text-surface-900">
                {{ transaction.customer?.phone ?? "-" }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div class="bg-white rounded-2xl border border-surface-200 p-2">
        <div class="px-4 py-4 border-b border-surface-100">
          <h2 class="text-base font-semibold text-surface-900">Items</h2>
        </div>

        <DataTable
          :value="transaction.items ?? []"
          dataKey="id"
          class="clean-table"
          :rowHover="true"
        >
          <Column header="Product" class="min-w-[16rem]">
            <template #body="{ data }">
              <div class="flex items-center gap-3">
                <img
                  v-if="data.product?.image"
                  :src="data.product.image"
                  :alt="data.product?.name ?? data.product.name"
                  class="w-10 h-10 rounded-full object-cover bg-surface-100"
                />
                <div
                  v-else
                  class="w-10 h-10 rounded-full bg-surface-100 flex items-center justify-center text-surface-400"
                >
                  <i class="pi pi-image"></i>
                </div>
                <span class="font-semibold text-surface-900">
                  {{ data.product?.name ?? data.product.name ?? "-" }}
                </span>
              </div>
            </template>
          </Column>

          <Column header="Price" class="min-w-[10rem]">
            <template #body="{ data }">
              <span class="text-surface-700">
                {{ formatPrice(getItemPrice(data)) }}
              </span>
            </template>
          </Column>

          <Column header="Quantity" class="min-w-[8rem]">
            <template #body="{ data }">
              <span class="text-surface-700">
                {{ getItemQuantity(data) }}
              </span>
            </template>
          </Column>

          <Column header="Subtotal" class="min-w-[10rem]">
            <template #body="{ data }">
              <span class="font-semibold text-surface-900">
                {{ formatPrice(getItemSubtotal(data)) }}
              </span>
            </template>
          </Column>
        </DataTable>

        <div class="flex justify-end px-6 py-6 border-t border-surface-100">
          <div class="w-full md:w-72 flex flex-col gap-2 text-sm">
            <div class="flex justify-between">
              <span class="text-surface-500">Subtotal</span>
              <span class="font-medium text-surface-900">
                {{ formatPrice(transaction.subtotal) }}
              </span>
            </div>
            <div class="flex justify-between">
              <span class="text-surface-500">Tax (PPN 11%)</span>
              <span class="font-medium text-surface-900">
                {{ formatPrice(getTransactionTax(transaction)) }}
              </span>
            </div>
            <div
              class="flex justify-between pt-2 mt-1 border-t border-surface-100 text-base"
            >
              <span class="font-bold text-surface-900">Total</span>
              <span class="font-bold text-primary-600">
                {{ formatPrice(getTransactionTotal(transaction)) }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
