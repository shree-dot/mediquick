
import type { Medicine, Order as AppOrderType, CartItem, ShippingDetails } from '@/types';
import prisma from '@/lib/db';
import type { OrderStatus as PrismaOrderStatus } from '@prisma/client';

// --- Existing Mock Data and localStorage Functions (kept for reference or gradual migration) ---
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

export async function getMedicines(): Promise<Medicine[]> {
  // TODO: Replace with Prisma call: await prisma.medicine.findMany();
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(mockMedicines.map(m => ({...m, imageUrl: `${m.imageUrl}?id=${m.id}`})));
    }, 500);
  });
}

export async function getMedicineById(id: string): Promise<Medicine | undefined> {
  // TODO: Replace with Prisma call: await prisma.medicine.findUnique({ where: { id } });
  return new Promise((resolve) => {
    setTimeout(() => {
      const medicine = mockMedicines.find(m => m.id === id);
      resolve(medicine ? {...medicine, imageUrl: `${medicine.imageUrl}?id=${medicine.id}`} : undefined);
    }, 300);
  });
}

const MOCK_ORDERS_STORAGE_KEY = 'mediQuickMockOrders';

export function generateOrderObject(items: CartItem[], shippingDetails: ShippingDetails): AppOrderType {
  const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const newOrder: AppOrderType = {
    id: `MQ${Date.now()}`,
    items,
    shippingDetails,
    totalAmount,
    orderDate: new Date().toISOString(),
    status: 'Pending',
  };
  return newOrder;
}

export function saveOrder(order: AppOrderType): void {
  if (typeof window !== 'undefined') {
    try {
      const existingOrders = localStorage.getItem(MOCK_ORDERS_STORAGE_KEY);
      const orders: AppOrderType[] = existingOrders ? JSON.parse(existingOrders) : [];
      orders.unshift(order);
      localStorage.setItem(MOCK_ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch (error) {
      console.error("Failed to save order to localStorage:", error);
    }
  } else {
    console.warn("Attempted to save order to localStorage in a non-browser environment.");
  }
}

export async function getOrderHistory(): Promise<AppOrderType[]> {
  // TODO: Replace with Prisma call to fetch orders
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

export async function getOrderById(orderId: string): Promise<AppOrderType | undefined> {
  // TODO: Replace with Prisma call to fetch a single order
    return new Promise(async (resolve) => {
        const orders = await getOrderHistory();
        const order = orders.find(o => o.id === orderId);
        resolve(order);
    });
}

export async function updateOrderStatus(orderId: string, newStatus: AppOrderType['status']): Promise<AppOrderType | null> {
  // TODO: Replace with Prisma call to update order status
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
    orders[orderIndex].orderDate = new Date().toISOString();
    localStorage.setItem(MOCK_ORDERS_STORAGE_KEY, JSON.stringify(orders));
    return orders[orderIndex];
  } catch (error) {
    console.error(`Failed to update status for order ${orderId}:`, error);
    return null;
  }
}

// --- New Prisma-based function for creating an order ---
export async function createOrderInDb(
  cartItems: CartItem[],
  shippingDetails: ShippingDetails // This is AppShippingDetails from '@/types'
): Promise<AppOrderType | null> {
  const totalAmount = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  try {
    // Use a transaction to ensure all or no operations are completed
    const createdPrismaOrderWithDetails = await prisma.$transaction(async (tx) => {
      // 1. Create the Order record
      const order = await tx.order.create({
        data: {
          // Shipping Details from your Prisma schema
          shippingName: shippingDetails.name,
          shippingPhone: shippingDetails.phone,
          shippingEmail: shippingDetails.email,
          shippingAddress: shippingDetails.address,
          shippingCity: shippingDetails.city,
          shippingState: shippingDetails.state,
          shippingPinCode: shippingDetails.pinCode,
          // Other Order fields
          totalAmount: totalAmount,
          orderDate: new Date(), // Prisma schema sets default, but explicit is fine
          status: 'Pending' as PrismaOrderStatus, // From your enum OrderStatus in schema.prisma
        },
      });

      // 2. Prepare OrderItem data
      const orderItemsData = cartItems.map(item => ({
        orderId: order.id,
        medicineId: item.id, // Assumes item.id is the ID of the Medicine
        quantity: item.quantity,
        price: item.price,    // This is priceAtPurchase, matches 'price' in OrderItem schema
      }));

      // 3. Create all OrderItem records
      await tx.orderItem.createMany({
        data: orderItemsData,
      });

      // 4. Return the created order with its items and related medicine details
      // This is important for mapping back to AppOrderType structure
      return tx.order.findUnique({
        where: { id: order.id },
        include: {
          items: { // 'items' is the relation field name in your Order model (Order -> OrderItem[])
            include: {
              medicine: true, // 'medicine' is the relation field in OrderItem model (OrderItem -> Medicine)
            },
          },
        },
      });
    });

    if (!createdPrismaOrderWithDetails) {
      console.error("Transaction failed or order not found after creation.");
      return null; // Transaction failed or didn't return the order
    }

    // 5. Map the Prisma Order object (with included relations) to your application's AppOrderType
    const appOrder: AppOrderType = {
      id: createdPrismaOrderWithDetails.id,
      orderDate: createdPrismaOrderWithDetails.orderDate.toISOString(),
      status: createdPrismaOrderWithDetails.status as AppOrderType['status'], // Cast if Prisma enum matches string type definition
      totalAmount: createdPrismaOrderWithDetails.totalAmount,
      shippingDetails: {
        name: createdPrismaOrderWithDetails.shippingName,
        phone: createdPrismaOrderWithDetails.shippingPhone,
        email: createdPrismaOrderWithDetails.shippingEmail,
        address: createdPrismaOrderWithDetails.shippingAddress,
        city: createdPrismaOrderWithDetails.shippingCity,
        state: createdPrismaOrderWithDetails.shippingState,
        pinCode: createdPrismaOrderWithDetails.shippingPinCode,
      },
      items: createdPrismaOrderWithDetails.items.map(orderItem => ({
        // Map Prisma's OrderItem and included Medicine to your CartItem structure for AppOrderType
        id: orderItem.medicine.id,
        name: orderItem.medicine.name,
        price: orderItem.price, // This is priceAtPurchase from OrderItem table
        manufacturer: orderItem.medicine.manufacturer,
        description: orderItem.medicine.description,
        imageUrl: orderItem.medicine.imageUrl,
        stock: orderItem.medicine.stock, // Current stock from Medicine table
        quantity: orderItem.quantity,
      })),
    };

    return appOrder;

  } catch (error) {
    console.error("Database Error: Failed to create order in DB:", error);
    // In a real app, you might want to throw a custom error or log more specifically
    return null;
  }
}

    