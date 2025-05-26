
import type { Medicine, Order as AppOrderType, CartItem, ShippingDetails } from '@/types';
import prisma from '@/lib/db';
import type { OrderStatus as PrismaOrderStatus, User, Prisma } from '@prisma/client';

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
    const whereClause: Prisma.MedicineWhereInput = {};
    if (searchTerm && searchTerm.trim() !== "") {
      whereClause.OR = [
        { name: { contains: searchTerm /*, mode: 'insensitive' // MySQL collation dependent */ } },
        { description: { contains: searchTerm /*, mode: 'insensitive' */ } },
        { manufacturer: { contains: searchTerm /*, mode: 'insensitive' */ } },
      ];
    }

    const medicinesFromDb = await prisma.medicine.findMany({
      where: whereClause,
      orderBy: { name: 'asc' },
    });
    return medicinesFromDb.map(med => ({
      ...med,
      // Ensure price is a number if your schema defines it as Decimal
      price: Number(med.price),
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
    return { 
      ...medicineFromDb,
      price: Number(medicineFromDb.price),
     };
  } catch (error) {
    console.error(`Database Error: Failed to fetch medicine with ID ${id}:`, error);
    return undefined;
  }
}

// --- Order Functions (using Prisma) ---
// Helper to map Prisma Order to your AppOrderType
function mapPrismaOrderToAppOrderType(prismaOrder: any): AppOrderType {
  if (!prismaOrder) return null as unknown as AppOrderType; // Should not happen if called with valid data
  return {
    id: prismaOrder.id,
    orderDate: prismaOrder.orderDate.toISOString(),
    status: prismaOrder.status as AppOrderType['status'], // Make sure PrismaOrderStatus matches AppOrderType status values
    totalAmount: Number(prismaOrder.totalAmount),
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
      price: Number(orderItem.price), // Price at time of purchase
      manufacturer: orderItem.medicine.manufacturer,
      description: orderItem.medicine.description,
      imageUrl: orderItem.medicine.imageUrl,
      stock: orderItem.medicine.stock, // Current stock
      quantity: orderItem.quantity,
    })),
  };
}


export async function createOrderInDb(
  cartItems: CartItem[],
  shippingDetails: ShippingDetails,
  userId?: string | null
): Promise<AppOrderType | null> {
  const totalAmount = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  try {
    const createdPrismaOrderWithDetails = await prisma.$transaction(async (tx) => {
      const orderData: Prisma.OrderCreateInput = {
        orderDate: new Date(),
        status: 'Pending' as PrismaOrderStatus,
        totalAmount: totalAmount,
        shippingName: shippingDetails.name,
        shippingPhone: shippingDetails.phone,
        shippingEmail: shippingDetails.email,
        shippingAddress: shippingDetails.address,
        shippingCity: shippingDetails.city,
        shippingState: shippingDetails.state,
        shippingPinCode: shippingDetails.pinCode,
      };
      if (userId) {
        orderData.user = { connect: { id: userId } };
      }

      const order = await tx.order.create({ data: orderData });

      const orderItemsData = cartItems.map(item => ({
        orderId: order.id,
        medicineId: item.id,
        quantity: item.quantity,
        price: item.price, // Price at the time of purchase
      }));

      await tx.orderItem.createMany({
        data: orderItemsData,
      });

      // Fetch the order again to include relations for mapping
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
    
    if (!createdPrismaOrderWithDetails) return null;
    return mapPrismaOrderToAppOrderType(createdPrismaOrderWithDetails);

  } catch (error) {
    console.error("Database Error: Failed to create order in DB:", error);
    return null;
  }
}

export async function getOrderHistory(userId: string, searchTerm?: string): Promise<AppOrderType[]> {
  try {
    const whereClause: Prisma.OrderWhereInput = { userId };

    if (searchTerm && searchTerm.trim() !== "") {
      const term = searchTerm.trim();
      whereClause.OR = [
        { id: { contains: term /*, mode: 'insensitive' */ } },
        { shippingName: { contains: term /*, mode: 'insensitive' */ } },
        { shippingEmail: { contains: term /*, mode: 'insensitive' */ } },
        {
          items: {
            some: {
              medicine: {
                name: {
                  contains: term /*, mode: 'insensitive' */,
                },
              },
            },
          },
        },
      ];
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
    console.error(`Database Error: Failed to fetch order history for user ${userId}:`, error);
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
        status: newStatus as PrismaOrderStatus, // Ensure AppOrderType['status'] is compatible with PrismaOrderStatus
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
