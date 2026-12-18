import type { Transaction } from "@/types/transactions";

export const PPN_RATE = 0.11;

export const formatPrice = (price: number | string | undefined): string => {
  return new Intl.NumberFormat(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(price ?? 0));
};

export const formatDate = (date?: string): string => {
  if (!date) return "-";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));
};

export const getTransactionTax = (
  transaction: Pick<Transaction, "subtotal" | "tax">,
): number => {
  const tax = Number(transaction.tax ?? 0);
  if (tax > 0) {
    return tax;
  }

  const subtotal = Number(transaction.subtotal ?? 0);
  return subtotal > 0 ? Number((subtotal * PPN_RATE).toFixed(2)) : 0;
};

export const getTransactionTotal = (
  transaction: Pick<Transaction, "subtotal" | "tax" | "total">,
): number => {
  const subtotal = Number(transaction.subtotal ?? 0);
  const tax = getTransactionTax(transaction);
  const total = Number(transaction.total ?? 0);

  if (Number(transaction.tax ?? 0) > 0 && total > 0) {
    return total;
  }

  return Number((subtotal + tax).toFixed(2));
};
