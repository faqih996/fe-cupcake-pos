<script setup lang="ts">
import { useAuthStore } from "@/stores/auth.store";
import { Button } from "primevue";
import { computed } from "vue";
import { useRouter } from "vue-router";

const router = useRouter();
const authStore = useAuthStore();

const fallbackRoute = computed(() =>
  authStore.hasPermission("view_dashboard_statistics")
    ? { name: "dashboard" }
    : { name: "pos" },
);

const fallbackLabel = computed(() =>
  authStore.hasPermission("view_dashboard_statistics")
    ? "Back to Dashboard"
    : "Go to POS",
);
</script>

<template>
  <div
    class="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-surface-50 font-sans text-surface-900 px-4"
  >
    <div class="w-full max-w-md">
      <div
        class="bg-white rounded-2xl border border-surface-200 p-8 md:p-10 text-center"
      >
        <div
          class="w-14 h-14 bg-red-50 border border-red-100 rounded-xl flex items-center justify-center text-red-600 mx-auto mb-5"
        >
          <i class="pi pi-lock text-2xl"></i>
        </div>

        <div
          class="inline-flex items-center px-3 py-1 rounded-full bg-surface-100 text-surface-600 text-xs font-semibold tracking-wider uppercase mb-3"
        >
          Error 403
        </div>

        <h1 class="text-2xl font-bold text-surface-900 mb-2">
          Access Forbidden
        </h1>

        <p class="text-surface-500 text-sm mb-8">
          You don't have permission to access this page. Please contact your
          administrator if you believe this is a mistake.
        </p>

        <div class="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button
            label="Go Back"
            icon="pi pi-arrow-left"
            severity="secondary"
            outlined
            type="button"
            class="w-full sm:w-auto"
            @click="router.back()"
          />

          <Button asChild v-slot="slotProps">
            <RouterLink
              :to="fallbackRoute"
              :class="[slotProps.class, 'w-full sm:w-auto']"
            >
              <i class="pi pi-home" />
              {{ fallbackLabel }}
            </RouterLink>
          </Button>
        </div>
      </div>
    </div>
  </div>
</template>
