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
