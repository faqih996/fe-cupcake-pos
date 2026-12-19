import api from "./axios";

export const getTransactions = (params: {
  page?: number;
  search?: string;
  limit?: number;
}) => {
  return api.get("/transactions", {
    params: params,
  });
};

export const getTransaction = (id: number) => api.get(`/transactions/${id}`);

export const createTransaction = (payload: {
  customer_id: number;
  items: {
    product_id: number;
    quantity: number;
  }[];
}) => api.post("/transactions", payload);
