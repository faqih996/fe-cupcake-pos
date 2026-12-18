import api from "./axios";

export interface CustomerPayload {
  name: string;
  phone: string;
}

export const getCustomers = (params: {
  page?: number;
  search?: string;
  limit?: number;
}) => {
  return api.get("/customers", {
    params: params,
  });
};

export const getCustomerOptions = (params?: { search?: string }) =>
  api.get("/customers/options", {
    params: params,
  });

export const getCustomer = (id: number) => api.get(`/customers/${id}`);

export const createCustomer = (payload: CustomerPayload) =>
  api.post("/customers", payload);

export const updateCustomer = (
  id: number,
  payload: Partial<CustomerPayload>,
) => api.put(`/customers/${id}`, payload);

export const deleteCustomer = (id: number) => api.delete(`/customers/${id}`);
