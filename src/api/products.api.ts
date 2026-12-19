import api from "./axios";

export interface ProductPayload {
  product_category_id: number;
  name: string;
  price: number;
  stock: number;
}

export const getProducts = (params: {
  page?: number;
  search?: string;
  limit?: number;
  product_category_id?: number;
}) => {
  return api.get("/products", {
    params: params,
  });
};

export const getProductsOptions = (params: {
  search?: string;
  limit?: number;
  product_category_id?: number;
}) => {
  return api.get("/products/options", {
    params: params,
  });
};

export const getProductOptions = (params?: { search?: string }) =>
  api.get("/products/options", {
    params: params,
  });

export const getProduct = (id: number) => api.get(`/products/${id}`);

export const createProduct = (payload: ProductPayload) =>
  api.post("/products", payload);

export const updateProduct = (id: number, payload: ProductPayload) =>
  api.put(`/products/${id}`, payload);

export const uploadProductImage = (id: number, formData: FormData) =>
  api.post(`/products/${id}/image`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

export const deleteProduct = (id: number) => api.delete(`/products/${id}`);
