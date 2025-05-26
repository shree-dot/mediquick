
import type { Medicine, Order, CartItem, ShippingDetails } from '@/types';

export const mockMedicines: Medicine[] = [
  {
    id: 'med1',
    name: 'Paracetamol 500mg',
    price: 2.50,
    manufacturer: 'HealthyPharm',
    description: 'Relieves pain and reduces fever. Common for headaches, colds, and flu.',
    imageUrl: 'https://placehold.co/300x200.png',
    stock: 100,
  },
  {
    id: 'med2',
    name: 'Ibuprofen 200mg',
    price: 3.75,
    manufacturer: 'Wellness Inc.',
    description: 'Anti-inflammatory drug for pain relief, fever reduction, and swelling.',
    imageUrl: 'https://placehold.co/300x200.png',
    stock: 75,
  },
  {
    id: 'med3',
    name: 'Amoxicillin 250mg',
    price: 12.00,
    manufacturer: 'MediCare Solutions',
    description: 'Antibiotic used to treat a variety of bacterial infections.',
    imageUrl: 'https://placehold.co/300x200.png',
    stock: 50,
  },
  {
    id: 'med4',
    name: 'Cetirizine 10mg',
    price: 5.50,
    manufacturer: 'AllergyRelief Co.',
    description: 'Antihistamine for allergy symptoms like hay fever and hives.',
    imageUrl: 'https://placehold.co/300x200.png',
    stock: 120,
  },
  {
    id: 'med5',
    name: 'Vitamin C 1000mg',
    price: 8.20,
    manufacturer: 'NutriBoost',
    description: 'Dietary supplement to boost immune system and antioxidant levels.',
    imageUrl: 'https://placehold.co/300x200.png',
    stock: 200,
  },
  {
    id: 'med6',
    name: 'Loratadine 10mg',
    price: 6.00,
    manufacturer: 'ClearDay Pharma',
    description: 'Non-drowsy antihistamine for allergy relief.',
    imageUrl: 'https://placehold.co/300x200.png',
    stock: 90,
  },
];

// Simulate fetching medicines
export async function getMedicines(): Promise<Medicine[]> {
  // In a real app, this would fetch from a database
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(mockMedicines.map(m => ({...m, imageUrl: `${m.imageUrl}?id=${m.id}`}))); // ensure unique placeholder images
    }, 500);
  });
}

export async function getMedicineById(id: string): Promise<Medicine | undefined> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const medicine = mockMedicines.find(m => m.id === id);
      resolve(medicine ? {...medicine, imageUrl: `${medicine.imageUrl}?id=${medicine.id}`} : undefined);
    }, 300);
  });
}

const MOCK_ORDERS_STORAGE_KEY = 'mediQuickMockOrders';

// Generates an order object - to be called server-side or client-side
export function generateOrderObject(items: CartItem[], shippingDetails: ShippingDetails): Order {
  const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const newOrder: Order = {
    id: `MQ${Date.now()}`,
    items,
    shippingDetails,
    totalAmount,
    orderDate: new Date().toISOString(),
    status: 'Pending',
  };
  return newOrder;
}

// Saves an order to localStorage - MUST be called client-side
export function saveOrder(order: Order): void {
  if (typeof window !== 'undefined') {
    try {
      const existingOrders = localStorage.getItem(MOCK_ORDERS_STORAGE_KEY);
      const orders: Order[] = existingOrders ? JSON.parse(existingOrders) : [];
      orders.unshift(order); // Add to the beginning
      localStorage.setItem(MOCK_ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch (error) {
      console.error("Failed to save order to localStorage:", error);
      // Handle error as appropriate for your application
    }
  } else {
    console.warn("Attempted to save order to localStorage in a non-browser environment.");
  }
}

// Fetches order history from localStorage - MUST be called client-side
export async function getOrderHistory(): Promise<Order[]> {
  return new Promise((resolve) => {
    setTimeout(() => {
      if (typeof window !== 'undefined') {
        const storedOrders = localStorage.getItem(MOCK_ORDERS_STORAGE_KEY);
        resolve(storedOrders ? JSON.parse(storedOrders) : []);
      } else {
        resolve([]); 
      }
    }, 500);
  });
}

// Fetches a single order by ID from localStorage - MUST be called client-side
export async function getOrderById(orderId: string): Promise<Order | undefined> {
    return new Promise(async (resolve) => {
        const orders = await getOrderHistory(); // getOrderHistory is already guarded
        const order = orders.find(o => o.id === orderId);
        resolve(order);
    });
}

// Updates the status of an order in localStorage - MUST be called client-side
export async function updateOrderStatus(orderId: string, newStatus: Order['status']): Promise<Order | null> {
  if (typeof window === 'undefined') {
    console.warn("Attempted to update order status in localStorage in a non-browser environment.");
    return null;
  }

  try {
    const orders = await getOrderHistory();
    const orderIndex = orders.findIndex(o => o.id === orderId);

    if (orderIndex === -1) {
      console.warn(`Order with ID ${orderId} not found for status update.`);
      return null;
    }

    orders[orderIndex].status = newStatus;
    orders[orderIndex].orderDate = new Date().toISOString(); // Optionally update order date to reflect change time

    localStorage.setItem(MOCK_ORDERS_STORAGE_KEY, JSON.stringify(orders));
    return orders[orderIndex];
  } catch (error) {
    console.error(`Failed to update status for order ${orderId}:`, error);
    return null;
  }
}
