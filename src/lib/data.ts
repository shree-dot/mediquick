
import type { Medicine, Order as AppOrderType, CartItem, ShippingDetails, BestSellingMedicineReportItem, ProductAffinityReportItem } from '@/types';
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
      const term = searchTerm.trim(); // Use the trimmed term
      whereClause.OR = [
        { name: { contains: term /* removed: mode: 'insensitive' */ } },
        { description: { contains: term /* removed: mode: 'insensitive' */ } },
        { manufacturer: { contains: term /* removed: mode: 'insensitive' */ } },
      ];
    }

    const medicinesFromDb = await prisma.medicine.findMany({
      where: whereClause,
      orderBy: { name: 'asc' },
    });
    return medicinesFromDb.map(med => ({
      ...med,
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
function mapPrismaOrderToAppOrderType(
  prismaOrder: Prisma.OrderGetPayload<{
    include: { items: { include: { medicine: true } }; user?: true };
  }>
): AppOrderType {
  if (!prismaOrder) return null as unknown as AppOrderType;
  return {
    id: prismaOrder.id,
    orderDate: prismaOrder.orderDate.toISOString(),
    status: prismaOrder.status as AppOrderType['status'],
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
    items: prismaOrder.items.map((orderItem) => ({
      id: orderItem.medicine.id,
      name: orderItem.medicine.name,
      price: Number(orderItem.price), // Price at time of purchase
      manufacturer: orderItem.medicine.manufacturer,
      description: orderItem.medicine.description,
      imageUrl: orderItem.medicine.imageUrl,
      stock: orderItem.medicine.stock, // Current stock
      quantity: orderItem.quantity,
    })),
    // userId: prismaOrder.userId || undefined, // Include userId if present
  };
}


export async function createOrderInDb(
  cartItems: CartItem[],
  shippingDetails: ShippingDetails,
  userId?: string | null // Optional userId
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
          user: true, // Include user if you want to return user info with the order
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
        { id: { contains: term } },
        { shippingName: { contains: term } },
        { shippingEmail: { contains: term } },
        {
          items: {
            some: {
              medicine: {
                name: {
                  contains: term,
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
        // user: true, // if you need user details with each order history item
      },
    });
    return ordersFromDb.map(order => mapPrismaOrderToAppOrderType(order as any)); // Cast as any to satisfy map function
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
        // user: true,
      },
    });

    if (!orderFromDb) {
      return undefined;
    }
    return mapPrismaOrderToAppOrderType(orderFromDb as any); // Cast as any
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
        // user: true,
      },
    });

    if (!updatedPrismaOrder) {
      console.warn(`Order with ID ${orderId} not found for status update or update failed.`);
      return null;
    }
    return mapPrismaOrderToAppOrderType(updatedPrismaOrder as any); // Cast as any
  } catch (error) {
    console.error(`Database Error: Failed to update status for order ${orderId}:`, error);
    return null;
  }
}

// --- Insights Data Functions ---
export async function getBestSellingMedicines(limit: number = 10): Promise<BestSellingMedicineReportItem[]> {
  try {
    const aggregatedItems = await prisma.orderItem.groupBy({
      by: ['medicineId'],
      _sum: {
        quantity: true,
      },
      orderBy: {
        _sum: {
          quantity: 'desc',
        },
      },
      take: limit,
    });

    if (!aggregatedItems || aggregatedItems.length === 0) {
      return [];
    }

    const medicineIds = aggregatedItems.map(item => item.medicineId);
    const medicines = await prisma.medicine.findMany({
      where: {
        id: { in: medicineIds },
      },
      select: {
        id: true,
        name: true,
        manufacturer: true,
        imageUrl: true,
      },
    });

    const medicineMap = new Map(medicines.map(med => [med.id, med]));

    const report = aggregatedItems.map(item => {
      const medicineDetails = medicineMap.get(item.medicineId);
      return {
        medicineId: item.medicineId,
        name: medicineDetails?.name || 'Unknown Medicine',
        manufacturer: medicineDetails?.manufacturer || 'Unknown Manufacturer',
        imageUrl: medicineDetails?.imageUrl,
        totalQuantitySold: item._sum.quantity || 0,
      };
    });

    // Sort again based on original order from groupBy as findMany doesn't guarantee order
    report.sort((a,b) => (aggregatedItems.find(agg => agg.medicineId === a.medicineId)?._sum.quantity || 0) < (aggregatedItems.find(agg => agg.medicineId === b.medicineId)?._sum.quantity || 0) ? 1 : -1 )


    return report;
  } catch (error) {
    console.error("Database Error: Failed to fetch best-selling medicines:", error);
    return [];
  }
}

export async function getProductAffinity(targetMedicineId: string, limit: number = 5): Promise<ProductAffinityReportItem[]> {
  try {
    // Find orders containing the target medicine
    const ordersWithTargetMedicine = await prisma.order.findMany({
      where: {
        items: {
          some: {
            medicineId: targetMedicineId,
          },
        },
      },
      include: {
        items: {
          select: {
            medicineId: true,
            // Optionally include medicine details if needed here, or fetch later
            medicine: {
              select: { name: true, imageUrl: true }
            }
          },
        },
      },
    });

    if (ordersWithTargetMedicine.length === 0) {
      return [];
    }

    const coPurchasedCounts: Record<string, { name: string; imageUrl?: string; count: number }> = {};

    ordersWithTargetMedicine.forEach(order => {
      // Check if the order actually contains more than one distinct item type.
      // If an order only has the target medicine (possibly multiple quantities), it doesn't offer affinity info.
      const distinctItemsInOrder = new Set(order.items.map(item => item.medicineId));
      if (distinctItemsInOrder.size <= 1) {
        return; // Skip this order if it only contains the target or is empty otherwise
      }

      order.items.forEach(item => {
        if (item.medicineId !== targetMedicineId) {
          if (!coPurchasedCounts[item.medicineId]) {
            coPurchasedCounts[item.medicineId] = {
              name: item.medicine.name,
              imageUrl: item.medicine.imageUrl,
              count: 0
            };
          }
          coPurchasedCounts[item.medicineId].count++;
        }
      });
    });

    const affinityReport = Object.entries(coPurchasedCounts)
      .map(([medicineId, data]) => ({
        medicineId,
        name: data.name,
        imageUrl: data.imageUrl,
        coPurchaseCount: data.count,
      }))
      .sort((a, b) => b.coPurchaseCount - a.coPurchaseCount)
      .slice(0, limit);

    return affinityReport;
  } catch (error) {
    console.error("Database Error: Failed to fetch product affinity:", error);
    return [];
  }
}
