export interface Customer {
  id: number;
  name: string;
  phone: string;
}

export interface CustomerOption {
  id: number;
  name: string;
  phone?: string;
}
