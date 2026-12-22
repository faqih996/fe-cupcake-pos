<script setup lang="ts">
import { getCategories } from "@/api/product-categories.api";
import { deleteProduct } from "@/api/products.api";
import { useProductStore } from "@/stores/product.store";
import type { ProductCategory } from "@/types/product-categories";
import { useDebounceFn } from "@vueuse/core";
import { storeToRefs } from "pinia";
import {
  Button,
  Column,
  ConfirmDialog,
  DataTable,
  IconField,
  InputIcon,
  InputText,
  Select,
  useConfirm,
  useToast,
} from "primevue";
import { computed, onMounted, ref } from "vue";
import { usePermission } from "@/composables/usePermission";

const { can } = usePermission();

const productStore = useProductStore();
const { fetch, setLimit, setPage, setCategory } = productStore;
const {
  items,
  loading,
  limit,
  currentPage,
  totalPages,
  pagination,
  search,
  productCategoryId,
} = storeToRefs(productStore);

const categories = ref<ProductCategory[]>([]);

const filteredItems = computed(() => {
  if (
    productCategoryId.value === null ||
    productCategoryId.value === undefined
  ) {
    return items.value;
  }

  const selectedCategory = categories.value.find(
    (category) => Number(category.id) === Number(productCategoryId.value),
  );

  return items.value.filter((item) => {
    const itemCategoryId = item.product_category_id ?? item.category?.id;
    if (itemCategoryId !== undefined && itemCategoryId !== null) {
      return Number(itemCategoryId) === Number(productCategoryId.value);
    }
    if (selectedCategory && item.category?.name) {
      return item.category.name === selectedCategory.name;
    }
    return false;
  });
});

const onCategoryChange = () => {
  setCategory(productCategoryId.value ?? null);
};

const onPage = (event: { page: number }) => {
  setPage(event.page + 1);
};

const onSearch = useDebounceFn(() => {
  setPage(1);
}, 400);

const formatPrice = (price: number | string) => {
  return new Intl.NumberFormat(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(price));
};

const confirm = useConfirm();
const toast = useToast();

const confirmDelete = (id: number) => {
  confirm.require({
    message: "Are you sure you want to delete this product?",
    header: "Confirmation",
    icon: "pi pi-exclamation-triangle",
    rejectProps: {
      label: "Cancel",
      severity: "secondary",
      outlined: true,
    },
    acceptProps: {
      label: "Delete",
      severity: "danger",
    },
    accept: async () => {
      try {
        await deleteProduct(id);
        toast.add({
          severity: "success",
          summary: "Deleted",
          detail: "Product deleted successfully",
          life: 3000,
        });
        fetch();
      } catch (error) {
        toast.add({
          severity: "error",
          summary: "Error",
          detail: "Failed to delete product",
          life: 3000,
        });
      }
    },
  });
};

const loadCategories = async () => {
  try {
    const res = await getCategories({ limit: 100 });
    categories.value = res.data.data.items ?? [];
  } catch (error) {
    console.error("Failed to fetch categories:", error);
  }
};

onMounted(() => {
  loadCategories();
  fetch();
});
</script>

<template>
  <div class="min-h-screen bg-surface-50 font-sans text-surface-900">
    <div class="flex justify-between items-center mb-8">
      <div>
        <h1 class="text-2xl font-bold text-surface-900 mb-1">Products</h1>

        <p class="text-surface-500 text-sm">The list here show all products</p>
      </div>

      <Button asChild v-slot="slotProps" v-if="can('create_products')">
        <RouterLink :to="{ name: 'products-create' }" :class="slotProps.class">
          Add Product
        </RouterLink>
      </Button>
    </div>

    <div class="bg-white rounded-2xl border border-surface-200 p-2">
      <div class="flex justify-between items-center px-4 py-4 gap-4">
        <IconField iconPosition="left" class="w-64 md:w-80">
          <InputIcon class="pi pi-search text-surface-400" />
          <InputText
            v-model="search"
            placeholder="Search"
            fluid
            @input="onSearch"
          />
        </IconField>

        <Select
          v-model="productCategoryId"
          :options="categories"
          optionLabel="name"
          optionValue="id"
          placeholder="All Categories"
          showClear
          filter
          class="w-52 md:w-64"
          @change="onCategoryChange"
        />
      </div>

      <DataTable
        :value="filteredItems"
        :loading="loading"
        dataKey="id"
        class="clean-table"
        :rowHover="true"
        lazy
        @page="onPage"
      >
        <Column field="name" header="Name" sortable class="min-w-[16rem]">
          <template #body="{ data }">
            <div class="flex items-center gap-3">
              <div class="relative">
                <img
                  v-if="data.image"
                  :src="data.image"
                  :alt="data.name"
                  class="w-10 h-10 rounded-full object-cover bg-surface-100"
                />
                <div
                  v-else
                  class="w-10 h-10 rounded-full bg-surface-100 flex items-center justify-center text-surface-400"
                >
                  <i class="pi pi-image"></i>
                </div>
              </div>
              <span class="font-semibold text-surface-900">
                {{ data.name }}
              </span>
            </div>
          </template>
        </Column>

        <Column header="Category" class="min-w-[12rem]">
          <template #body="{ data }">
            <span class="text-surface-700">
              {{ data.category?.name ?? "-" }}
            </span>
          </template>
        </Column>

        <Column field="price" header="Price" sortable class="min-w-[10rem]">
          <template #body="{ data }">
            <span class="font-medium text-surface-900">
              {{ formatPrice(data.price) }}
            </span>
          </template>
        </Column>

        <Column field="stock" header="Stock" sortable class="min-w-[8rem]">
          <template #body="{ data }">
            <span class="text-surface-700">{{ data.stock }}</span>
          </template>
        </Column>

        <Column header="Action" style="width: 5rem">
          <template #body="{ data }">
            <div class="flex items-center gap-2">
              <router-link
                :to="{
                  name: 'products-edit',
                  params: { id: data.id },
                }"
                v-if="can('edit_products')"
              >
                <Button
                  icon="pi pi-pencil"
                  text
                  rounded
                  severity="primary"
                  class="w-9! h-9! border-surface-200! text-surface-400! hover:text-primary-600! hover:border-primary-600! hover:bg-primary-50!"
                />
              </router-link>
              <Button
                icon="pi pi-trash"
                text
                rounded
                severity="danger"
                class="w-9! h-9! border-surface-200! text-surface-400! hover:text-red-600! hover:border-red-600! hover:bg-red-50!"
                @click="confirmDelete(data.id)"
                v-if="can('delete_products')"
              />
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
          {{ pagination.total }} products
        </span>
      </div>
    </div>
  </div>

  <ConfirmDialog />
</template>
