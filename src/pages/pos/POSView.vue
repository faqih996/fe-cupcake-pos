<script setup lang="ts">
import { createCustomer, getCustomerOptions } from "@/api/customers.api";
import { getProductsOptions } from "@/api/products.api";
import { usePostStore } from "@/stores/pos.store";
import type { Customer, CustomerOption } from "@/types/customers";
import type { Product } from "@/types/products";
import { formatDate } from "@/utils/transaction";
import { useDebounceFn } from "@vueuse/core";
import { storeToRefs } from "pinia";
import {
  Button,
  Dialog,
  IconField,
  InputIcon,
  InputNumber,
  InputText,
  Message,
  Select,
  useToast,
} from "primevue";
import { onMounted, ref } from "vue";
import { usePermission } from "@/composables/usePermission";

const { can } = usePermission();

const toast = useToast();

const products = ref<Product[]>([]);
const productsLoading = ref(false);
const productsSearch = ref("");
const paymentAmount = ref(0);

const customers = ref<CustomerOption[]>([]);
const customersLoading = ref(false);
const customerModalVisible = ref(false);
const customerSubmitting = ref(false);
const customerErrors = ref<Record<string, string[]>>({});
const customerForm = ref({
  name: "",
  phone: "",
});

const showReceiptModal = ref(false);
const receiptData = ref<{
  date: string;
  code: string;
  customer: Customer | CustomerOption;
  items: {
    name: string;
    quantity: number;
    price: number;
    subtotal: number;
  }[];
  subtotal: number;
  tax: number;
  total: number;
  payment: number;
  change: number;
} | null>(null);

const PosStore = usePostStore();
const {
  cart,
  subtotal,
  tax,
  total,
  customerId,
  loading: checkoutLoading,
} = storeToRefs(PosStore);
const { addToCart, removeFromCart, updateQuantity, clearCart, checkout } =
  PosStore;

const LoadProducts = async (search?: string) => {
  productsLoading.value = true;

  try {
    const res = await getProductsOptions({
      search: search || undefined,
      limit: 10,
    });
    products.value = res.data.data;
  } catch (error) {
    console.log("Failed to load products:", error);
  } finally {
    productsLoading.value = false;
  }
};

const loadCustomers = async () => {
  customersLoading.value = true;

  try {
    const res = await getCustomerOptions();
    const data = res.data.data;
    customers.value = Array.isArray(data) ? data : (data?.items ?? []);
  } catch (error) {
    console.error("Failed to load customers:", error);
  } finally {
    customersLoading.value = false;
  }
};

const openCustomerModal = () => {
  customerForm.value = {
    name: "",
    phone: "",
  };
  customerErrors.value = {};
  customerModalVisible.value = true;
};

const submitCustomer = async () => {
  customerSubmitting.value = true;
  customerErrors.value = {};

  const payload = {
    name: customerForm.value.name,
    phone: customerForm.value.phone,
  };

  try {
    const res = await createCustomer(payload);
    const created = res.data.data;

    await loadCustomers();

    if (created?.id) {
      if (!customers.value.some((customer) => customer.id === created.id)) {
        customers.value.unshift(created);
      }
      customerId.value = created.id;
    }

    toast.add({
      severity: "success",
      summary: "Success",
      detail: "Customer created successfully",
      life: 3000,
    });

    customerModalVisible.value = false;
  } catch (error: any) {
    console.error("Submit error:", error.response?.data ?? error);

    if (error.response?.status === 422) {
      customerErrors.value = error.response.data.errors ?? {};
      return;
    }

    toast.add({
      severity: "error",
      summary: "Error",
      detail: error.response?.data?.message ?? "Something went wrong",
      life: 3000,
    });
  } finally {
    customerSubmitting.value = false;
  }
};

const onProductSearch = useDebounceFn(() => {
  LoadProducts(productsSearch.value);
}, 400);

const formatPrice = (price: number | string) => {
  return new Intl.NumberFormat(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(price));
};

const handleAddToCart = (product: Product) => {
  const added = addToCart(product);

  if (!added) {
    toast.add({
      severity: "warn",
      summary: "Stock Not Enough",
      detail: `Stock for ${product.name} is not enough (available: ${product.stock})`,
      life: 3000,
    });
  }
};

const handleUpdateQuantity = (productId: number, quantity: number) => {
  const updated = updateQuantity(productId, quantity);

  if (!updated) {
    const item = cart.value.find((i) => i.product.id === productId);
    toast.add({
      severity: "warn",
      summary: "Stock Not Enough",
      detail: item
        ? `Stock for ${item.product.name} is not enough (available: ${item.product.stock})`
        : "Stock is not enough",
      life: 3000,
    });
  }
};

const handleCheckout = async () => {
  if (!customerId.value) {
    toast.add({
      severity: "warn",
      summary: "Warning",
      detail: "Please select a customer",
      life: 3000,
    });

    return;
  }

  if (cart.value.length === 0) {
    toast.add({
      severity: "warn",
      summary: "Warning",
      detail: "Please add at least one item to cart",
      life: 3000,
    });

    return;
  }

  const insufficientItem = cart.value.find(
    (item) => item.quantity > item.product.stock,
  );
  if (insufficientItem) {
    toast.add({
      severity: "warn",
      summary: "Stock Not Enough",
      detail: `Stock for ${insufficientItem.product.name} is not enough (available: ${insufficientItem.product.stock})`,
      life: 3000,
    });

    return;
  }

  if (paymentAmount.value < total.value) {
    toast.add({
      severity: "warn",
      summary: "Warning",
      detail: "Payment amount is less than the total",
      life: 3000,
    });

    return;
  }

  const fallbackCustomer = customers.value.find(
    (c) => c.id === customerId.value,
  );
  const fallbackItems = cart.value.map((item) => ({
    name: item.product.name,
    quantity: item.quantity,
    price: Number(item.product.price),
    subtotal: Number(item.product.price) * item.quantity,
  }));
  const fallbackSubtotal = subtotal.value;
  const fallbackTax = tax.value;

  try {
    const res = await checkout();
    const receiptSubtotal = Number(res?.subtotal ?? fallbackSubtotal);
    const receiptTax =
      Number(res?.tax ?? 0) > 0 ? Number(res.tax) : fallbackTax;
    const receiptTotal =
      Number(res?.tax ?? 0) > 0 && Number(res?.total ?? 0) > 0
        ? Number(res.total)
        : receiptSubtotal + receiptTax;

    receiptData.value = {
      code: res?.code ?? "-",
      customer: res?.customer ?? fallbackCustomer ?? { id: 0, name: "-" },
      date: res?.created_at
        ? formatDate(res.created_at)
        : formatDate(new Date().toISOString()),
      items:
        Array.isArray(res?.items) && res.items.length > 0
          ? res.items.map((item: any) => {
              const qty = Number(item.quantity ?? item.qty ?? 0);
              const price = Number(item.price ?? item.product?.price ?? 0);
              return {
                name:
                  item.name ?? item.product?.name ?? item.product_name ?? "-",
                quantity: qty,
                price,
                subtotal: Number(item.subtotal ?? item.total ?? price * qty),
              };
            })
          : fallbackItems,
      subtotal: receiptSubtotal,
      tax: receiptTax,
      total: receiptTotal,
      payment: paymentAmount.value,
      change: paymentAmount.value - receiptTotal,
    };

    showReceiptModal.value = true;
  } catch (error: any) {
    toast.add({
      severity: "error",
      summary: "Error",
      detail:
        error.response?.data?.message ?? error.message ?? "An error occurred",
      life: 3000,
    });
  }
};

const closeReceiptModal = () => {
  showReceiptModal.value = false;
  receiptData.value = null;
  paymentAmount.value = 0;

  LoadProducts();
  loadCustomers();
};

onMounted(() => {
  LoadProducts();
  loadCustomers();
});
</script>

<template>
  <div class="min-h-screen bg-surface-50 font-sans text-surface-900">
    <div class="flex justify-between items-center mb-8">
      <div>
        <h1 class="text-2xl font-bold text-surface-900 mb-1">POS</h1>

        <p class="text-surface-500 text-sm">Create New Transaction</p>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div class="lg:col-span-2">
        <div class="bg-white rounded-2xl border border-surface-200 p-4">
          <IconField iconPosition="left" class="mb-4">
            <InputIcon class="pi pi-search text-surface-400" />
            <InputText
              v-model="productsSearch"
              placeholder="Search..."
              class="w-full bg-surface-50 border-surface-200 focus:bg-white focus:border-primary-500"
              @input="onProductSearch"
            />
          </IconField>

          <div
            v-if="productsLoading"
            class="text-center py-12 text-surface-500"
          >
            Loading Products....
          </div>

          <div
            v-else-if="products.length === 0"
            class="text-center py-12 text-surface-500"
          >
            No products found.
          </div>

          <div
            v-else
            class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3"
          >
            <button
              @click="handleAddToCart(product)"
              v-for="product in products"
              :key="product.id"
              class="group p-3 rounded-xl border border-surface-200 hover:border-primary-500 hover:shadow-md transition-all text-left bg-white"
              :disabled="product.stock === 0"
              :class="
                product.stock === 0 ? 'opacity-50 cursor-not-allowed' : ''
              "
            >
              <div
                class="aspect-square rounded-lg bg-surface-100 mb-2 overflow-hidden"
              >
                <img
                  v-if="product.image"
                  :src="product.image"
                  :alt="product.name"
                  class="w-full h-full object-cover"
                />

                <div
                  v-else
                  class="w-full h-full flex items-center justify-center"
                >
                  <span class="text-surface-500 text-sm">No Image</span>
                </div>
              </div>

              <div class="text-sm font-medium text-surface-900 truncate">
                {{ product.name }}
              </div>
              <div class="text-sm text-primary-500">
                {{ formatPrice(product.price) }}
              </div>
              <div class="text-sm font-medium text-surface-900 truncate">
                Stock: {{ product.stock }}
              </div>
            </button>
          </div>
        </div>
      </div>

      <div class="lg:col-span-1">
        <div
          class="bg-white rounded-2xl border border-surface-200 p-4 sticky top-4"
        >
          <h2 class="text-lg font-semibold text-surface-900 mb-4">Cart</h2>

          <div class="mb-4">
            <label class="text-sm font-medium text-surface-700 mb-2 block">
              Customer
            </label>
            <div class="flex items-center gap-2">
              <Select
                v-model="customerId"
                :options="customers"
                optionLabel="name"
                optionValue="id"
                placeholder="Select Customer"
                filter
                showClear
                :loading="customersLoading"
                class="flex-1 min-w-0"
              >
                <template #option="{ option }">
                  <div class="flex flex-col">
                    <span class="font-medium text-surface-900">
                      {{ option.name }}
                    </span>
                    <span v-if="option.phone" class="text-xs text-surface-500">
                      {{ option.phone }}
                    </span>
                  </div>
                </template>
              </Select>
              <Button
                type="button"
                icon="pi pi-plus"
                severity="secondary"
                outlined
                aria-label="Add Customer"
                @click="openCustomerModal"
              />
            </div>
          </div>

          <div
            v-if="cart.length === 0"
            class="text-center py-8 text-surface-400"
          >
            <i class="pi pi-shopping-cart text-3xl mb-2"></i>
            <p class="text-sm">Cart is Empty</p>
          </div>

          <div
            v-else
            ref="cartContainer"
            class="space-y-2 mb-4 max-h-80 overflow-y-auto"
          >
            <div
              v-for="item in cart"
              :key="item.product.id"
              class="p-3 rounded-lg bg-surface-50"
            >
              <div class="flex items-center gap-3">
                <div
                  class="w-10 h-10 rounded-lg bg-surface-200 overflow-hidden flex shrink-0"
                >
                  <img
                    v-if="item.product.image"
                    :src="item.product.image"
                    :alt="item.product.name"
                    class="w-full h-full object-cover"
                  />

                  <div
                    v-else
                    class="w-full h-full flex items-center justify-center"
                  >
                    <span class="text-surface-500 text-sm">No Image</span>
                  </div>
                </div>

                <div class="flex-1 min-w-0">
                  <div class="text-sm font-medium text-surface-900 truncate">
                    {{ item.product.name }}
                  </div>

                  <div class="text-sm text-primary-500">
                    {{ formatPrice(item.product.price) }}
                  </div>
                </div>

                <Button
                  icon="pi pi-trash"
                  text
                  rounded
                  size="small"
                  severity="danger"
                  class="w-7 h-7 flex shrink-0"
                  @click="removeFromCart(item.product.id)"
                />
              </div>

              <div
                class="flex items-center justify-between mt-2 pt-2 border-t border-surface-200"
              >
                <div class="flex items-center gap-1">
                  <Button
                    icon="pi pi-minus"
                    text
                    rounded
                    size="small"
                    severity="secondary"
                    class="w-7 h-7"
                    @click="
                      handleUpdateQuantity(item.product.id, item.quantity - 1)
                    "
                  />
                  <span
                    class="w-8 text-center text-sm font-medium text-surface-900"
                    >{{ item.quantity }}</span
                  >
                  <Button
                    icon="pi pi-plus"
                    text
                    rounded
                    size="small"
                    severity="secondary"
                    class="w-7 h-7"
                    @click="
                      handleUpdateQuantity(item.product.id, item.quantity + 1)
                    "
                  />
                </div>

                <div class="text-sm font-semibold text-surface-900">
                  {{ formatPrice(item.product.price * item.quantity) }}
                </div>
              </div>
            </div>
          </div>
          <div
            v-if="cart.length > 0"
            class="border-t border-surface-900 pt-4 space-y-2"
          >
            <div class="flex justify-between text-sm text-surface-600">
              <span>Subtotal</span>
              <span>{{ formatPrice(subtotal) }}</span>
            </div>

            <div class="flex justify-between text-sm text-surface-600">
              <span>Tax (11%)</span>
              <span>{{ formatPrice(tax) }}</span>
            </div>

            <div
              class="flex justify-between text-lg font-bold text-surface-900 border-t border-surface-900 pt-2"
            >
              <span>Total</span>
              <span>{{ formatPrice(total) }}</span>
            </div>

            <div class="pt-3 border-t border-surface-100">
              <label class="text-sm font-medium text-surface-700 mb-2 block"
                >Payment Amount</label
              >
              <InputNumber
                v-model="paymentAmount"
                mode="currency"
                currency="IDR"
                locale="id-ID"
                placeholder="Enter payment amount"
                class="w-full"
              />
            </div>
          </div>

          <div class="mt-4 space-y-2">
            <Button
              label="Checkout"
              icon="pi pi-check"
              class="w-full"
              :loading="checkoutLoading"
              @click="handleCheckout"
              v-if="can('create_transactions')"
            />
            <Button
              label="Clear Cart"
              icon="pi pi-trash"
              class="w-full"
              severity="secondary"
              :disabled="cart.length === 0"
              @click="clearCart"
            />
          </div>
        </div>
      </div>
    </div>

    <Dialog
      v-model:visible="customerModalVisible"
      modal
      header="Create Customer"
      class="w-full max-w-md"
    >
      <form @submit.prevent="submitCustomer" class="flex flex-col gap-4 pt-2">
        <div class="flex flex-col gap-2">
          <label for="customer-name" class="font-medium text-surface-900">
            Name<span class="text-red-600">*</span>
          </label>

          <InputText
            id="customer-name"
            v-model="customerForm.name"
            type="text"
            placeholder="John Doe..."
            fluid
            class="!bg-surface-50 focus:!bg-white border-surface-200"
            :invalid="!!customerErrors.name"
          />

          <Message
            v-if="customerErrors.name"
            severity="error"
            size="small"
            variant="simple"
          >
            {{ customerErrors.name[0] }}
          </Message>
        </div>

        <div class="flex flex-col gap-2">
          <label for="customer-phone" class="font-medium text-surface-900">
            Phone<span class="text-red-600">*</span>
          </label>

          <InputText
            id="customer-phone"
            v-model="customerForm.phone"
            type="text"
            placeholder="08123456789..."
            fluid
            class="!bg-surface-50 focus:!bg-white border-surface-200"
            :invalid="!!customerErrors.phone"
          />

          <Message
            v-if="customerErrors.phone"
            severity="error"
            size="small"
            variant="simple"
          >
            {{ customerErrors.phone[0] }}
          </Message>
        </div>

        <div
          class="flex justify-end gap-3 pt-4 mt-2 border-t border-surface-100"
        >
          <Button
            label="Cancel"
            severity="secondary"
            text
            type="button"
            @click="customerModalVisible = false"
          />
          <Button
            type="submit"
            label="Save Customer"
            icon="pi pi-check"
            :loading="customerSubmitting"
          />
        </div>
      </form>
    </Dialog>

    <Dialog
      modal
      header="Transaction Receipt"
      :style="{ width: '28rem' }"
      :closable="false"
      v-model:visible="showReceiptModal"
    >
      <div v-if="receiptData" class="text-sm">
        <!-- Header -->
        <div
          class="text-center mb-4 pb-3 border-b border-dashed border-surface-300"
        >
          <div class="text-base font-semibold">Cupcake POS</div>
          <div class="text-xs text-surface-600">{{ receiptData.date }}</div>
        </div>

        <!-- Transaction Info -->
        <div class="mb-3 space-y-1">
          <div class="text-base font-semibold">
            <div class="text-surface-500">Transaction Code:</div>
            <div class="font-mono font-semibold">{{ receiptData.code }}</div>
          </div>
          <div class="text-base font-semibold">
            <div class="text-surface-500">Customer:</div>
            <div class="font-mono font-semibold">
              {{ receiptData.customer?.name }}
            </div>
          </div>
        </div>

        <!-- Items -->
        <div class="border-t border-dashed border-surface-300 py-3 space-y-2">
          <div
            v-for="(item, idx) in receiptData.items"
            :key="idx"
            class="flex justify-between"
          >
            <div class="flex-1">
              <div class="font-medium">{{ item.name }}</div>
              <div class="text-xs text-surface-500">
                {{ item.quantity }} x {{ formatPrice(item.price) }}
              </div>
            </div>
            <div>{{ formatPrice(item.subtotal) }}</div>
          </div>
        </div>

        <!-- Totals -->
        <div class="border-t border-dashed border-surface-300 pt-3 space-y-1">
          <div class="flex justify-between text-surface-600">
            <span>Subtotal</span>
            <span>{{ formatPrice(receiptData.subtotal) }}</span>
          </div>
          <div class="flex justify-between text-surface-600">
            <span>Tax (11%)</span>
            <span>{{ formatPrice(receiptData.tax) }}</span>
          </div>
          <div class="flex justify-between text-surface-600">
            <span>Total</span>
            <span>{{ formatPrice(receiptData.total) }}</span>
          </div>
          <div class="flex justify-between text-surface-600">
            <span>Payment</span>
            <span>{{ formatPrice(receiptData.payment) }}</span>
          </div>
          <div class="flex justify-between text-surface-600">
            <span>Change</span>
            <span>{{ formatPrice(receiptData.change) }}</span>
          </div>
        </div>

        <!-- Footer -->
        <div
          class="text-center mt-4 pt-3 border-t border-dashed border-surface-300"
        >
          <div class="text-sm text-surface-400">
            Thank you for your order. Have a good day
          </div>
        </div>

        <div
          class="flex justify-end gap-2 mt-4 pt-4 border-t border-surface-200"
        >
          <Button
            label="print Receipt"
            icon="pi pi-print"
            severity="secondary"
            outlined
          />
          <Button label="Ok" icon="pi pi-check" @click="closeReceiptModal" />
        </div>
      </div>
    </Dialog>
  </div>
</template>
