
import type { Medicine, Order as AppOrderType, CartItem, ShippingDetails } from '@/types';
import prisma from '@/lib/db';
import type { OrderStatus as PrismaOrderStatus } from '@prisma/client';

// --- Medicine Functions (using Prisma) ---

export async function getMedicines(): Promise<Medicine[]> {
  try {
    const medicinesFromDb = await prisma.medicine.findMany({
      orderBy: { name: 'asc' }, // Optional: order medicines by name
    });
    // Prisma's returned type should be compatible if your schema matches your type.
    // Ensure all fields in your Medicine type are present in the Prisma model.
    return medicinesFromDb.map(med => ({
      ...med,
      // Prisma returns DateTime objects for date fields if any; ensure they are handled if your type expects strings.
      // (Your Medicine type does not have date fields currently)
    }));
  } catch (error) {
    console.error("Database Error: Failed to fetch medicines:", error);
    // Depending on your error handling strategy, you might throw the error or return an empty array.
    // For a user-facing app, returning empty or a specific error state might be better than crashing.
    return [];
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

// --- Order Functions (using Prisma) ---

/**
 * Maps a Prisma Order object (with included items and medicines) to the AppOrderType.
 */
function mapPrismaOrderToAppOrderType(prismaOrder: any): AppOrderType {
  if (!prismaOrder) return null as unknown as AppOrderType; // Should not happen if called with valid prismaOrder
  return {
    id: prismaOrder.id,
    orderDate: prismaOrder.orderDate.toISOString(),
    status: prismaOrder.status as AppOrderType['status'], // Assumes PrismaOrderStatus aligns with AppOrderType status
    totalAmount: prismaOrder.totalAmount,
    shippingDetails: {
      name: prismaOrder.shippingName,
      phone: prismaOrder.shippingPhone,
      email: prismaOrder.shippingEmail,
      address: prismaOrder.shippingAddress,
      city: prismaOrder.shippingCity,
      state: prismaOrder.shippingState,
      pinCode: prismaOrder.shippingPinCode,
    },
    items: prismaOrder.items.map((orderItem: any) => ({
      id: orderItem.medicine.id,
      name: orderItem.medicine.name,
      price: orderItem.price, // This is priceAtPurchase from OrderItem schema
      manufacturer: orderItem.medicine.manufacturer,
      description: orderItem.medicine.description,
      imageUrl: orderItem.medicine.imageUrl,
      stock: orderItem.medicine.stock, // Current stock, not stock at time of purchase
      quantity: orderItem.quantity,
    })),
  };
}

export async function createOrderInDb(
  cartItems: CartItem[],
  shippingDetails: ShippingDetails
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
          status: 'Pending' as PrismaOrderStatus, // Prisma's OrderStatus enum
        },
      });

      const orderItemsData = cartItems.map(item => ({
        orderId: order.id,
        medicineId: item.id,
        quantity: item.quantity,
        price: item.price, // Storing priceAtPurchase in OrderItem's 'price' field
      }));

      await tx.orderItem.createMany({
        data: orderItemsData,
      });

      // Fetch the complete order with relations to map it correctly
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
    return mapPrismaOrderToAppOrderType(createdPrismaOrderWithDetails);
  } catch (error) {
    console.error("Database Error: Failed to create order in DB:", error);
    return null;
  }
}

export async function getOrderHistory(): Promise<AppOrderType[]> {
  try {
    const ordersFromDb = await prisma.order.findMany({
      orderBy: {
        orderDate: 'desc', // Show newest orders first
      },
      include: {
        items: {
          include: {
            medicine: true,
          },
        },
      },
    });
    return ordersFromDb.map(mapPrismaOrderToAppOrderType);
  } catch (error) {
    console.error("Database Error: Failed to fetch order history:", error);
    return [];
  }
}

export async function getOrderById(orderId: string): Promise<AppOrderType | undefined> {
  try {
    const orderFromDb = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          include: {
            medicine: true,
          },
        },
      },
    });

    if (!orderFromDb) {
      return undefined;
    }
    return mapPrismaOrderToAppOrderType(orderFromDb);
  } catch (error) {
    console.error(`Database Error: Failed to fetch order with ID ${orderId}:`, error);
    return undefined;
  }
}

export async function updateOrderStatus(orderId: string, newStatus: AppOrderType['status']): Promise<AppOrderType | null> {
  try {
    const updatedPrismaOrder = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: newStatus as PrismaOrderStatus,
        // orderDate: new Date(), // Kept for consistency with previous localStorage version.
                                 // This effectively makes orderDate an 'updatedAt' for status changes.
                                 // If you want orderDate to be fixed at creation, remove this line.
      },
      include: {
        items: {
          include: {
            medicine: true,
          },
        },
      },
    });

    if (!updatedPrismaOrder) {
      console.warn(`Order with ID ${orderId} not found for status update or update failed.`);
      return null;
    }
    return mapPrismaOrderToAppOrderType(updatedPrismaOrder);
  } catch (error) {
    console.error(`Database Error: Failed to update status for order ${orderId}:`, error);
    return null;
  }
}
