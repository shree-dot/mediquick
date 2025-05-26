
import type { Medicine, Order as AppOrderType, CartItem, ShippingDetails } from '@/types';
import prisma from '@/lib/db';
import type { OrderStatus as PrismaOrderStatus, User } from '@prisma/client';

// --- User Functions ---
export async function findUserByEmailOrCreate(email: string): Promise<User | null> {
  if (!email) return null;
  try {
    let user = await prisma.user.findUnique({
      where: { email },
    });
    if (!user) {
      user = await prisma.user.create({
        data: { email },
      });
    }
    return user;
  } catch (error) {
    console.error("Database Error: Failed to find or create user:", error);
    return null;
  }
}


// --- Medicine Functions (using Prisma) ---
export async function getMedicines(searchTerm?: string): Promise<Medicine[]> {
  try {
    const whereClause: any = {};
    if (searchTerm) {
      whereClause.OR = [
        { name: { contains: searchTerm, mode: 'insensitive' } },
        { description: { contains: searchTerm, mode: 'insensitive' } },
        { manufacturer: { contains: searchTerm, mode: 'insensitive' } },
      ];
    }

    const medicinesFromDb = await prisma.medicine.findMany({
      where: whereClause,
      orderBy: { name: 'asc' },
    });
    return medicinesFromDb.map(med => ({
      ...med,
    }));
  } catch (error) {
    console.error("Database Error: Failed to fetch medicines:", error);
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
    return { ...medicineFromDb };
  } catch (error) {
    console.error(`Database Error: Failed to fetch medicine with ID ${id}:`, error);
    return undefined;
  }
}

// --- Order Functions (using Prisma) ---
function mapPrismaOrderToAppOrderType(prismaOrder: any): AppOrderType {
  if (!prismaOrder) return null as unknown as AppOrderType;
  return {
    id: prismaOrder.id,
    orderDate: prismaOrder.orderDate.toISOString(),
    status: prismaOrder.status as AppOrderType['status'],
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
      price: orderItem.price,
      manufacturer: orderItem.medicine.manufacturer,
      description: orderItem.medicine.description,
      imageUrl: orderItem.medicine.imageUrl,
      stock: orderItem.medicine.stock,
      quantity: orderItem.quantity,
    })),
  };
}

export async function createOrderInDb(
  cartItems: CartItem[],
  shippingDetails: ShippingDetails,
  userId?: string | null // Add userId parameter
): Promise<AppOrderType | null> {
  const totalAmount = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  try {
    const createdPrismaOrderWithDetails = await prisma.$transaction(async (tx) => {
      const orderData: any = {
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
      };
      if (userId) {
        orderData.userId = userId;
      }

      const order = await tx.order.create({ data: orderData });

      const orderItemsData = cartItems.map(item => ({
        orderId: order.id,
        medicineId: item.id,
        quantity: item.quantity,
        price: item.price,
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
    return mapPrismaOrderToAppOrderType(createdPrismaOrderWithDetails);
  } catch (error) {
    console.error("Database Error: Failed to create order in DB:", error);
    return null;
  }
}

export async function getOrderHistory(userId?: string): Promise<AppOrderType[]> {
  try {
    const whereClause: any = {};
    if (userId) {
      whereClause.userId = userId;
    } else {
      // If no userId is provided, maybe return no orders or handle as an error
      // For this simple implementation, if no userId, it means user is not logged in, so no orders.
      return [];
    }

    const ordersFromDb = await prisma.order.findMany({
      where: whereClause,
      orderBy: {
        orderDate: 'desc',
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

export async function updateOrderStatusInDb(orderId: string, newStatus: AppOrderType['status']): Promise<AppOrderType | null> {
  try {
    const updatedPrismaOrder = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: newStatus as PrismaOrderStatus,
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
