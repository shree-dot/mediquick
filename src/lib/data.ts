
import type { Medicine, Order as AppOrderType, CartItem, ShippingDetails } from '@/types';
import prisma from '@/lib/db';
import type { OrderStatus as PrismaOrderStatus } from '@prisma/client';

// --- Mock Data (can be removed once database seeding is complete and app fully relies on DB) ---
export const mockMedicines: Medicine[] = [
  {
    id: 'med1', // If using CUIDs in DB, these IDs won't match unless you manually insert them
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
  // ... other mock medicines
];

// --- Updated Prisma-based functions ---

export async function getMedicines(): Promise<Medicine[]> {
  try {
    const medicinesFromDb = await prisma.medicine.findMany();
    // Ensure the returned data matches your 'Medicine' type structure if needed
    // Prisma's returned type should be compatible if your schema matches your type.
    return medicinesFromDb.map(med => ({
        ...med,
        // Prisma returns DateTime objects for date fields, ensure they are handled if your type expects strings
    }));
  } catch (error) {
    console.error("Database Error: Failed to fetch medicines:", error);
    return []; // Return empty array on error or implement more robust error handling
  }
}

export async function getMedicineById(id: string): Promise<Medicine | undefined> {
  try {
    const medicineFromDb = await prisma.medicine.findUnique({
      where: { id },
    });
    if (!medicineFromDb) {
      return undefined;
    }
    // Ensure compatibility with your Medicine type
    return { ...medicineFromDb };
  } catch (error) {
    console.error(`Database Error: Failed to fetch medicine with ID ${id}:`, error);
    return undefined;
  }
}


// --- Functions for Orders (some still using localStorage, to be migrated) ---

const MOCK_ORDERS_STORAGE_KEY = 'mediQuickMockOrders';


// This function creates an order in the database using Prisma
export async function createOrderInDb(
  cartItems: CartItem[],
  shippingDetails: ShippingDetails // This is AppShippingDetails from '@/types'
): Promise<AppOrderType | null> {
  const totalAmount = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  try {
    const createdPrismaOrderWithDetails = await prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          shippingName: shippingDetails.name,
          shippingPhone: shippingDetails.phone,
          shippingEmail: shippingDetails.email,
          shippingAddress: shippingDetails.address,
          shippingCity: shippingDetails.city,
          shippingState: shippingDetails.state,
          shippingPinCode: shippingDetails.pinCode,
          totalAmount: totalAmount,
          orderDate: new Date(),
          status: 'Pending' as PrismaOrderStatus,
        },
      });

      const orderItemsData = cartItems.map(item => ({
        orderId: order.id,
        medicineId: item.id, // This 'item.id' MUST exist in the Medicine table
        quantity: item.quantity,
        price: item.price, // This maps to the 'price' field in OrderItem schema
      }));

      await tx.orderItem.createMany({
        data: orderItemsData,
      });

      return tx.order.findUnique({
        where: { id: order.id },
        include: {
          items: {
            include: {
              medicine: true,
            },
          },
        },
      });
    });

    if (!createdPrismaOrderWithDetails) {
      console.error("Transaction failed or order not found after creation.");
      return null;
    }

    const appOrder: AppOrderType = {
      id: createdPrismaOrderWithDetails.id,
      orderDate: createdPrismaOrderWithDetails.orderDate.toISOString(),
      status: createdPrismaOrderWithDetails.status as AppOrderType['status'],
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
        id: orderItem.medicine.id,
        name: orderItem.medicine.name,
        price: orderItem.price, // This is priceAtPurchase from OrderItem table
        manufacturer: orderItem.medicine.manufacturer,
        description: orderItem.medicine.description,
        imageUrl: orderItem.medicine.imageUrl,
        stock: orderItem.medicine.stock,
        quantity: orderItem.quantity,
      })),
    };

    return appOrder;

  } catch (error) {
    console.error("Database Error: Failed to create order in DB:", error);
    return null;
  }
}


// The following functions still use localStorage and need to be migrated to Prisma:

export async function getOrderHistory(): Promise<AppOrderType[]> {
  // TODO: Replace with Prisma call to fetch orders
  // Example: const ordersFromDb = await prisma.order.findMany({ include: { items: { include: { medicine: true } } } });
  // Then map ordersFromDb to AppOrderType[]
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
  // Example: const orderFromDb = await prisma.order.findUnique({ where: { id: orderId }, include: { items: { include: { medicine: true } } } });
  // Then map orderFromDb to AppOrderType
    return new Promise(async (resolve) => {
        const orders = await getOrderHistory(); // Still uses localStorage based getOrderHistory
        const order = orders.find(o => o.id === orderId);
        resolve(order);
    });
}

export async function updateOrderStatus(orderId: string, newStatus: AppOrderType['status']): Promise<AppOrderType | null> {
  // TODO: Replace with Prisma call to update order status
  // Example: const updatedOrderFromDb = await prisma.order.update({ where: { id: orderId }, data: { status: newStatus as PrismaOrderStatus, orderDate: new Date() }, include: { items: { include: { medicine: true } } } });
  // Then map updatedOrderFromDb to AppOrderType
  if (typeof window === 'undefined') {
    console.warn("Attempted to update order status in localStorage in a non-browser environment.");
    return null;
  }
  try {
    const orders = await getOrderHistory(); // Still uses localStorage based getOrderHistory
    const orderIndex = orders.findIndex(o => o.id === orderId);
    if (orderIndex === -1) {
      console.warn(`Order with ID ${orderId} not found for status update.`);
      return null;
    }
    orders[orderIndex].status = newStatus;
    orders[orderIndex].orderDate = new Date().toISOString(); // Also update orderDate when status changes
    localStorage.setItem(MOCK_ORDERS_STORAGE_KEY, JSON.stringify(orders));
    return orders[orderIndex];
  } catch (error) {
    console.error(`Failed to update status for order ${orderId}:`, error);
    return null;
  }
}

// Legacy localStorage functions (to be phased out or kept for cart only)
export function generateOrderObject(items: CartItem[], shippingDetails: ShippingDetails): AppOrderType {
  const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const newOrder: AppOrderType = {
    id: `MQ${Date.now()}`, // This ID generation will be handled by Prisma now
    items,
    shippingDetails,
    totalAmount,
    orderDate: new Date().toISOString(),
    status: 'Pending',
  };
  return newOrder;
}

export function saveOrder(order: AppOrderType): void {
  // This function is for localStorage and likely won't be needed for orders once Prisma is fully integrated.
  // The cart itself might still use localStorage until checkout.
  if (typeof window !== 'undefined') {
    try {
      const existingOrders = localStorage.getItem(MOCK_ORDERS_STORAGE_KEY);
      const orders: AppOrderType[] = existingOrders ? JSON.parse(existingOrders) : [];
      orders.unshift(order); // Add new order to the beginning
      localStorage.setItem(MOCK_ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch (error) {
      console.error("Failed to save order to localStorage:", error);
    }
  } else {
    console.warn("Attempted to save order to localStorage in a non-browser environment.");
  }
}
