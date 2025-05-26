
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
}
