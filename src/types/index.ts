
export interface Medicine {
  id: string;
  name: string;
  price: number;
  manufacturer: string;
  description: string;
  imageUrl: string;
  stock: number;
}

export interface CartItem extends Medicine {
  quantity: number;
}

export interface ShippingDetails {
  name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
}

export interface Order {
  id: string;
  items: CartItem[];
  shippingDetails: ShippingDetails;
  totalAmount: number;
  orderDate: string; // ISO string date
  status: 'Pending' | 'Shipped' | 'Delivered' | 'Cancelled';
  // userId?: string; // If orders are associated with users
}

// --- New Types for Insights ---
export interface BestSellingMedicineReportItem {
  medicineId: string;
  name: string;
  manufacturer: string;
  totalQuantitySold: number;
  imageUrl?: string; // Optional, for display
}

export interface ProductAffinityReportItem {
  medicineId: string;
  name: string;
  coPurchaseCount: number;
  imageUrl?: string; // Optional, for display
}
