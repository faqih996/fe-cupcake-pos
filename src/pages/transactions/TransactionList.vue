<script setup lang="ts">
import { useTransactionStore } from "@/stores/transaction.store";
import {
  formatDate,
  formatPrice,
  getTransactionTax,
  getTransactionTotal,
} from "@/utils/transaction";
import { useDebounceFn } from "@vueuse/core";
import { storeToRefs } from "pinia";
import {
  Button,
  Column,
  DataTable,
  IconField,
  InputIcon,
  InputText,
  Select,
} from "primevue";
import { onMounted } from "vue";

const transactionStore = useTransactionStore();
const { fetch, setLimit, setPage } = transactionStore;
const { items, loading, limit, currentPage, totalPages, pagination, search } =
  storeToRefs(transactionStore);

const onPage = (event: { page: number }) => {
  setPage(event.page + 1);
};

const onSearch = useDebounceFn(() => {
  setPage(1);
}, 400);

onMounted(() => {
  fetch();
});
</script>

<template>
  <div class="min-h-screen bg-surface-50 font-sans text-surface-900">
    <div class="flex justify-between items-center mb-8">
      <div>
        <h1 class="text-2xl font-bold text-surface-900 mb-1">Transactions</h1>

        <p class="text-surface-500 text-sm">
          The list here show all transactions
        </p>
      </div>
    </div>

    <div class="bg-white rounded-2xl border border-surface-200 p-2">
      <div
        class="flex flex-col md:flex-row justify-between items-center px-4 py-4 gap-4"
      >
        <IconField iconPosition="left" class="w-full md:w-80">
          <InputIcon class="pi pi-search text-surface-400" />
          <InputText
            v-model="search"
            placeholder="Search by code or customer"
            fluid
            @input="onSearch"
          />
        </IconField>
      </div>

      <DataTable
        :value="items"
        :loading="loading"
        dataKey="id"
        class="clean-table"
        :rowHover="true"
        lazy
        @page="onPage"
      >
        <Column field="code" header="Code" sortable class="min-w-[12rem]">
          <template #body="{ data }">
            <router-link
              :to="{
                name: 'transactions-detail',
                params: { id: data.id },
              }"
              class="font-semibold text-primary-600 hover:underline"
            >
              {{ data.code }}
            </router-link>
          </template>
        </Column>

        <Column header="Customer" class="min-w-[12rem]">
          <template #body="{ data }">
            <span class="text-surface-700">
              {{ data.customer?.name ?? "-" }}
            </span>
          </template>
        </Column>

        <Column
          field="subtotal"
          header="Subtotal"
          sortable
          class="min-w-[8rem]"
        >
          <template #body="{ data }">
            <span class="text-surface-700">
              {{ formatPrice(data.subtotal) }}
            </span>
          </template>
        </Column>

        <Column
          field="tax"
          header="Tax (PPN 11%)"
          sortable
          class="min-w-[9rem]"
        >
          <template #body="{ data }">
            <span class="text-surface-700">
              {{ formatPrice(getTransactionTax(data)) }}
            </span>
          </template>
        </Column>

        <Column field="total" header="Total" sortable class="min-w-[8rem]">
          <template #body="{ data }">
            <span class="font-semibold text-surface-900">
              {{ formatPrice(getTransactionTotal(data)) }}
            </span>
          </template>
        </Column>

        <Column
          field="created_at"
          header="Date"
          sortable
          class="min-w-[12rem]"
        >
          <template #body="{ data }">
            <span class="text-surface-500 text-sm">
              {{ formatDate(data.created_at) }}
            </span>
          </template>
        </Column>

        <Column header="Action" style="width: 5rem">
          <template #body="{ data }">
            <div class="flex items-center gap-2">
              <router-link
                :to="{
                  name: 'transactions-detail',
                  params: { id: data.id },
                }"
              >
                <Button
                  icon="pi pi-eye"
                  text
                  rounded
                  severity="primary"
                  class="w-9! h-9! border-surface-200! text-surface-400! hover:text-primary-600! hover:border-primary-600! hover:bg-primary-50!"
                />
              </router-link>
            </div>
          </template>
        </Column>
      </DataTable>

      <div
        class="flex justify-between items-center px-4 py-4 border-t border-surface-100 gap-4"
      >
        <div class="flex items-center gap-2">
          <span class="text-sm text-surface-500"> Rows per page: </span>

          <Select
            :model-value="limit"
            :options="[5, 10, 20, 50, 100]"
            @update:model-value="setLimit"
          />
        </div>

        <div class="flex items-center gap-4">
          <Button
            icon="pi pi-chevron-left"
            text
            rounded
            severity="secondary"
            :disabled="currentPage === 1"
            @click="setPage(currentPage - 1)"
            class="w-9! h-9! border! border-surface-500! hover:bg-surface-50"
          />

          <span class="text-sm font-medium text-surface-600">
            {{ currentPage }} of {{ totalPages }}
          </span>

          <Button
            icon="pi pi-chevron-right"
            text
            rounded
            severity="secondary"
            :disabled="currentPage === totalPages"
            @click="setPage(currentPage + 1)"
            class="w-9! h-9! border! border-surface-500! hover:bg-surface-50"
          />
        </div>

        <span class="text-sm text-surface-500">
          Showing {{ pagination.from ?? 0 }} to {{ pagination.to ?? 0 }} of
          {{ pagination.total }} transactions
        </span>
      </div>
    </div>
  </div>
</template>
