<script setup lang="ts">
import { getCategories } from "@/api/product-categories.api";
import {
  createProduct,
  getProduct,
  updateProduct,
  uploadProductImage,
  type ProductPayload,
} from "@/api/products.api";
import router from "@/router";
import type { ProductCategory } from "@/types/product-categories";
import {
  Button,
  FileUpload,
  InputNumber,
  InputText,
  Message,
  Select,
  useToast,
} from "primevue";
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useRoute } from "vue-router";

const route = useRoute();
const toast = useToast();

const loading = ref(false);
const categories = ref<ProductCategory[]>([]);
const errors = ref<Record<string, string[]>>({});

const form = ref<{
  id: number;
  product_category_id: number | null;
  name: string;
  price: number | null;
  stock: number | null;
}>({
  id: 0,
  product_category_id: null,
  name: "",
  price: null,
  stock: null,
});

const productId = computed<number | null>(() =>
  route.params.id ? Number(route.params.id) : null,
);

const isEdit = computed(() => !!productId.value);

const selectedFile = ref<File | null>(null);
const imagePreview = ref<string | null>(null);
let objectUrl: string | null = null;

const revokePreviewUrl = () => {
  if (objectUrl) {
    URL.revokeObjectURL(objectUrl);
    objectUrl = null;
  }
};

const onFileSelect = (event: { files: File[] }) => {
  const file = event.files[0];

  if (!file) return;

  revokePreviewUrl();
  selectedFile.value = file;
  objectUrl = URL.createObjectURL(file);
  imagePreview.value = objectUrl;
};

const loadCategories = async () => {
  try {
    const res = await getCategories({ limit: 100 });
    categories.value = res.data.data.items ?? [];
  } catch (error) {
    toast.add({
      severity: "error",
      summary: "Error",
      detail: "Failed to fetch categories",
      life: 3000,
    });
  }
};

const submit = async () => {
  loading.value = true;
  errors.value = {};

  const payload = {
    product_category_id: form.value.product_category_id,
    name: form.value.name,
    price: form.value.price,
    stock: form.value.stock,
  } as unknown as ProductPayload;

  try {
    // 1. Create / Update product
    if (isEdit.value || form.value.id) {
      await updateProduct(form.value.id, payload);
    } else {
      const res = await createProduct(payload);
      form.value.id = res.data.data.id;
    }

    // 2. Upload image if selected
    if (selectedFile.value) {
      const fd = new FormData();
      fd.append("image", selectedFile.value);
      await uploadProductImage(form.value.id, fd);
    }

    toast.add({
      severity: "success",
      summary: "Success",
      detail: isEdit.value
        ? "Product updated successfully"
        : "Product created successfully",
      life: 3000,
    });

    router.push({ name: "products" });
  } catch (error: any) {
    console.error("Submit error:", error.response?.data ?? error);

    if (error.response?.status === 422) {
      errors.value = error.response.data.errors ?? {};
      return;
    }

    toast.add({
      severity: "error",
      summary: "Error",
      detail: error.response?.data?.message ?? "Something went wrong",
      life: 3000,
    });
  } finally {
    loading.value = false;
  }
};

onMounted(async () => {
  loading.value = true;

  try {
    await loadCategories();

    if (isEdit.value) {
      const res = await getProduct(productId.value!);
      const data = res.data.data;

      form.value.id = data.id;
      form.value.product_category_id =
        data.product_category_id ?? data.category?.id ?? null;
      form.value.name = data.name;
      form.value.price = data.price !== undefined ? Number(data.price) : null;
      form.value.stock = data.stock !== undefined ? Number(data.stock) : null;
      imagePreview.value = data.image ?? null;

      if (
        data.category &&
        !categories.value.some((cat) => cat.id === data.category.id)
      ) {
        categories.value.push(data.category);
      }
    }
  } catch (error) {
    toast.add({
      severity: "error",
      summary: "Error",
      detail: "Failed to fetch product data",
      life: 3000,
    });
  } finally {
    loading.value = false;
  }
});

onBeforeUnmount(() => {
  revokePreviewUrl();
});
</script>

<template>
  <div class="min-h-screen bg-surface-50 font-sans text-surface-900">
    <div class="flex justify-between items-center mb-8">
      <div>
        <h1 class="text-2xl font-bold text-surface-900 mb-1">
          <span v-if="isEdit"> Edit Product </span>
          <span v-else> Create Product </span>
        </h1>

        <p class="text-surface-500 text-sm">
          <span v-if="isEdit"> Update product details </span>
          <span v-else> Create a new product </span>
        </p>
      </div>

      <Button asChild v-slot="slotProps">
        <RouterLink :to="{ name: 'products' }" :class="slotProps.class">
          <i class="pi pi-arrow-left" />
          Back
        </RouterLink>
      </Button>
    </div>

    <div class="bg-white rounded-2xl border border-surface-200 overflow-hidden">
      <form @submit.prevent="submit">
        <div
          class="p-6 md:p-8 grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12"
        >
          <div class="md:col-span-4 flex flex-col gap-4">
            <label class="text-sm font-semibold text-surface-900">
              Product Image
            </label>
            <div
              class="w-full aspect-square rounded-xl bg-surface-50 border-2 border-dashed border-surface-200 flex flex-col items-center justify-center relative overflow-hidden group hover:border-primary-500 transition-colors"
            >
              <img
                v-if="imagePreview"
                :src="imagePreview"
                class="h-full w-full object-cover"
              />
              <div
                v-else
                class="flex flex-col items-center gap-2 text-surface-400"
              >
                <i class="pi pi-image text-4xl opacity-50"></i>
                <span class="text-sm font-medium">No image selected</span>
              </div>
            </div>

            <div class="flex flex-col gap-2">
              <FileUpload
                mode="basic"
                @select="onFileSelect"
                accept="image/jpeg,image/png,image/jpg,image/gif,image/svg+xml"
                :auto="false"
                :maxFileSize="2097152"
                chooseLabel="Choose Image"
                class="w-full"
              />
              <small class="text-surface-500">
                Max file size: 2MB. Format: JPEG, PNG, JPG, GIF, SVG.
              </small>

              <Message
                v-if="errors.image"
                severity="error"
                size="small"
                variant="simple"
              >
                {{ errors.image[0] }}
              </Message>
            </div>
          </div>

          <div class="md:col-span-8 flex flex-col gap-4">
            <div class="flex flex-col gap-2">
              <label
                for="product_category_id"
                class="font-medium text-surface-900"
              >
                Category<span class="text-red-600">*</span>
              </label>

              <Select
                inputId="product_category_id"
                v-model="form.product_category_id"
                :options="categories"
                optionLabel="name"
                optionValue="id"
                placeholder="Select a category"
                filter
                fluid
                class="!bg-surface-50 focus:!bg-white border-surface-200"
                :invalid="!!errors.product_category_id"
              />

              <Message
                v-if="errors.product_category_id"
                severity="error"
                size="small"
                variant="simple"
              >
                {{ errors.product_category_id[0] }}
              </Message>
            </div>

            <div class="flex flex-col gap-2">
              <label for="name" class="font-medium text-surface-900">
                Name<span class="text-red-600">*</span>
              </label>

              <InputText
                id="name"
                v-model="form.name"
                type="text"
                placeholder="Chocolate Cupcake..."
                fluid
                class="!bg-surface-50 focus:!bg-white border-surface-200"
                :invalid="!!errors.name"
              />

              <Message
                v-if="errors.name"
                severity="error"
                size="small"
                variant="simple"
              >
                {{ errors.name[0] }}
              </Message>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="flex flex-col gap-2">
                <label for="price" class="font-medium text-surface-900">
                  Price<span class="text-red-600">*</span>
                </label>

                <InputNumber
                  inputId="price"
                  v-model="form.price"
                  :min="0"
                  :minFractionDigits="0"
                  :maxFractionDigits="2"
                  placeholder="0"
                  fluid
                  inputClass="!bg-surface-50 focus:!bg-white border-surface-200"
                  :invalid="!!errors.price"
                />

                <Message
                  v-if="errors.price"
                  severity="error"
                  size="small"
                  variant="simple"
                >
                  {{ errors.price[0] }}
                </Message>
              </div>

              <div class="flex flex-col gap-2">
                <label for="stock" class="font-medium text-surface-900">
                  Stock<span class="text-red-600">*</span>
                </label>

                <InputNumber
                  inputId="stock"
                  v-model="form.stock"
                  :min="0"
                  :useGrouping="false"
                  placeholder="0"
                  fluid
                  inputClass="!bg-surface-50 focus:!bg-white border-surface-200"
                  :invalid="!!errors.stock"
                />

                <Message
                  v-if="errors.stock"
                  severity="error"
                  size="small"
                  variant="simple"
                >
                  {{ errors.stock[0] }}
                </Message>
              </div>
            </div>

            <div
              class="flex justify-end pt-4 mt-auto border-t border-surface-100"
            >
              <div class="flex gap-3">
                <Button
                  label="Cancel"
                  severity="secondary"
                  text
                  type="button"
                  @click="router.back()"
                ></Button>
                <Button
                  type="submit"
                  label="Save Product"
                  icon="pi pi-check"
                  :loading="loading"
                ></Button>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  </div>
</template>
