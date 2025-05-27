
import type {
  Medicine,
  Order as AppOrderType,
  CartItem,
  ShippingDetails,
  BestSellingMedicineReportItem,
  ProductAffinityReportItem,
  Doctor as AppDoctorType,
  Consultation as AppConsultationType,
  ConsultationStatus as AppConsultationStatus,
  Prescription as AppPrescriptionType,
  PrescriptionItemDetails,
} from '@/types';
import prisma from '@/lib/db';
import type { User, OrderStatus as PrismaOrderStatus, Prisma, ConsultationStatus as PrismaConsultationStatus, Doctor } from '@prisma/client';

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
      const term = searchTerm.trim();
      // Basic case-insensitive search for MySQL often relies on DB collation.
      // For more control, specific MySQL functions via $queryRaw or extensions might be needed.
      // Here, we assume default collation might be case-insensitive or user accepts case-sensitive.
      whereClause.OR = [
        { name: { contains: term /* mode: 'insensitive' // Not supported by default on MySQL */ } },
        { description: { contains: term /* mode: 'insensitive' */ } },
        { manufacturer: { contains: term /* mode: 'insensitive' */ } },
      ];
    }

    const medicinesFromDb = await prisma.medicine.findMany({
      where: whereClause,
      orderBy: { name: 'asc' },
    });
    return medicinesFromDb.map(med => ({
      ...med,
      price: Number(med.price), // Ensure price is a number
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
      price: Number(medicineFromDb.price), // Ensure price is a number
    };
  } catch (error) {
    console.error(`Database Error: Failed to fetch medicine with ID ${id}:`, error);
    return undefined;
  }
}

// --- Order Functions (using Prisma) ---
function mapPrismaOrderToAppOrderType(
  prismaOrder: Prisma.OrderGetPayload<{
    include: { items: { include: { medicine: true } }; user?: true; prescription?: true };
  }>
): AppOrderType {
  if (!prismaOrder) return null as unknown as AppOrderType; // Should not happen if called with valid prismaOrder
  return {
    id: prismaOrder.id,
    userId: prismaOrder.userId,
    orderDate: prismaOrder.orderDate.toISOString(),
    status: prismaOrder.status as AppOrderType['status'], // Prisma OrderStatus should align with AppOrderType status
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
      id: orderItem.medicine.id, // This is medicineId, but CartItem uses 'id' for the product's ID
      name: orderItem.medicine.name,
      price: Number(orderItem.price), // Price at time of purchase
      manufacturer: orderItem.medicine.manufacturer,
      description: orderItem.medicine.description,
      imageUrl: orderItem.medicine.imageUrl,
      stock: orderItem.medicine.stock, // Current stock
      quantity: orderItem.quantity,
    })),
    prescriptionId: prismaOrder.prescriptionId,
  };
}

export async function createOrderInDb(
  cartItems: CartItem[],
  shippingDetails: ShippingDetails,
  userId?: string | null,
  prescriptionId?: string | null,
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
      if (prescriptionId) {
        orderData.prescription = { connect: { id: prescriptionId } };
      }

      const order = await tx.order.create({ data: orderData });

      const orderItemsData = cartItems.map(item => ({
        orderId: order.id,
        medicineId: item.id,
        quantity: item.quantity,
        price: item.price, // Price at the time of purchase from CartItem
      }));

      await tx.orderItem.createMany({
        data: orderItemsData,
      });

      // Fetch the order again to include relations for mapping
      return tx.order.findUnique({
        where: { id: order.id },
        include: {
          items: { include: { medicine: true } },
          user: true,
          prescription: true,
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

export async function getOrderHistory(userId?: string | null, searchTerm?: string): Promise<AppOrderType[]> {
  try {
    const whereClause: Prisma.OrderWhereInput = {};
    if (userId) {
      whereClause.userId = userId;
    }

    if (searchTerm && searchTerm.trim() !== "") {
      const term = searchTerm.trim();
      const searchConditions: Prisma.OrderWhereInput[] = [
        { id: { contains: term } },
        { shippingName: { contains: term } },
        { shippingEmail: { contains: term } },
        { items: { some: { medicine: { name: { contains: term } } } } },
      ];
      if(whereClause.OR) {
        // If OR conditions already exist (e.g. from other filters), combine with AND
        whereClause.AND = [{OR: whereClause.OR}, {OR: searchConditions}];
        delete whereClause.OR; // remove original OR to avoid conflict
      } else {
        whereClause.OR = searchConditions;
      }
    }

    const ordersFromDb = await prisma.order.findMany({
      where: whereClause,
      orderBy: { orderDate: 'desc' },
      include: {
        items: { include: { medicine: true } },
        user: true,
        prescription: true,
      },
    });
    return ordersFromDb.map(order => mapPrismaOrderToAppOrderType(order));
  } catch (error) {
    console.error(`Database Error: Failed to fetch order history for user ${userId || 'all users'}:`, error);
    return [];
  }
}

export async function getOrderById(orderId: string): Promise<AppOrderType | undefined> {
  try {
    const orderFromDb = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: { include: { medicine: true } },
        user: true,
        prescription: true,
      },
    });

    if (!orderFromDb) return undefined;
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
      data: { status: newStatus as PrismaOrderStatus }, // Cast to Prisma's enum type
      include: {
        items: { include: { medicine: true } },
        user: true,
        prescription: true,
      },
    });

    if (!updatedPrismaOrder) return null;
    return mapPrismaOrderToAppOrderType(updatedPrismaOrder);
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
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: limit,
    });

    if (!aggregatedItems || aggregatedItems.length === 0) return [];

    const medicineIds = aggregatedItems.map(item => item.medicineId);
    const medicines = await prisma.medicine.findMany({
      where: { id: { in: medicineIds } },
      select: { id: true, name: true, manufacturer: true, imageUrl: true },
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
    }).sort((a, b) => b.totalQuantitySold - a.totalQuantitySold); // Ensure sorting is correct
    return report;
  } catch (error) {
    console.error("Database Error: Failed to fetch best-selling medicines:", error);
    return [];
  }
}

export async function getProductAffinity(targetMedicineId: string, limit: number = 5): Promise<ProductAffinityReportItem[]> {
  try {
    // Find orders that contain the target medicine
    const ordersWithTargetMedicine = await prisma.order.findMany({
      where: { items: { some: { medicineId: targetMedicineId } } },
      include: { items: { include: { medicine: true } } }, // Include items and their medicine details
    });

    if (ordersWithTargetMedicine.length === 0) return [];

    const coPurchasedCounts: Record<string, { name: string; imageUrl?: string; count: number }> = {};

    ordersWithTargetMedicine.forEach(order => {
      // Check if the order has more than one distinct item type
      const distinctItemsInOrder = new Set(order.items.map(item => item.medicineId));
      if (distinctItemsInOrder.size <= 1) return; // Skip if only the target medicine or one type of item

      order.items.forEach(item => {
        if (item.medicineId !== targetMedicineId) { // Don't count the target medicine itself
          if (!coPurchasedCounts[item.medicineId]) {
            coPurchasedCounts[item.medicineId] = { name: item.medicine.name, imageUrl: item.medicine.imageUrl, count: 0 };
          }
          coPurchasedCounts[item.medicineId].count++;
        }
      });
    });

    // Convert the counts object to an array, sort, and take the top N
    return Object.entries(coPurchasedCounts)
      .map(([medicineId, data]) => ({
        medicineId,
        name: data.name,
        imageUrl: data.imageUrl,
        coPurchaseCount: data.count,
      }))
      .sort((a, b) => b.coPurchaseCount - a.coPurchaseCount)
      .slice(0, limit);
  } catch (error) {
    console.error("Database Error: Failed to fetch product affinity:", error);
    return [];
  }
}


// --- Doctor & Consultation Data Functions ---

export async function getAllDoctors(): Promise<AppDoctorType[]> {
  try {
    const doctors = await prisma.doctor.findMany({
      orderBy: { name: 'asc' },
    });
    // Assuming Prisma Doctor model matches AppDoctorType or needs minimal mapping
    return doctors;
  } catch (error) {
    console.error("Database Error: Failed to fetch doctors:", error);
    return [];
  }
}
export class UserNotFoundError extends Error {
  constructor(message = "User not found for the provided ID.") {
    super(message);
    this.name = "UserNotFoundError";
  }
}

export async function scheduleConsultationInDb(
  userId: string,
  doctorId: string,
  scheduledTime: Date
): Promise<AppConsultationType | null> {
  try {
    const userExists = await prisma.user.findUnique({ where: { id: userId } });
    if (!userExists) {
      throw new UserNotFoundError(`User with ID ${userId} not found.`);
    }

    const consultation = await prisma.consultation.create({
      data: {
        userId,
        doctorId,
        scheduledTime,
        status: 'Scheduled' as PrismaConsultationStatus, // Prisma enum
      },
      include: { user: {select: {id: true, email: true}}, doctor: true }, // Include related data
    });
    return {
      ...consultation,
      scheduledTime: consultation.scheduledTime.toISOString(),
      createdAt: consultation.createdAt.toISOString(),
      updatedAt: consultation.updatedAt.toISOString(),
      status: consultation.status as AppConsultationStatus, // Cast to your app's enum type
      // prescriptionId will be null by default
    };
  } catch (error) {
    if (error instanceof UserNotFoundError) {
      console.warn(error.message); // Log specific user not found errors
      throw error; // Re-throw to be caught by the action
    }
    console.error("Database Error: Failed to schedule consultation:", error);
    return null;
  }
}

export async function getUserConsultations(userId: string): Promise<AppConsultationType[]> {
  try {
    const consultations = await prisma.consultation.findMany({
      where: { userId },
      orderBy: { scheduledTime: 'desc' },
      include: { user: {select: {id: true, email: true}}, doctor: true, prescription: { select: { id: true } } }, // Include prescription ID
    });
    return consultations.map(c => ({
      ...c,
      scheduledTime: c.scheduledTime.toISOString(),
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
      status: c.status as AppConsultationStatus,
      prescriptionId: c.prescription?.id || null, // Map prescriptionId
    }));
  } catch (error)
{
    console.error("Database Error: Failed to fetch user consultations:", error);
    return [];
  }
}

export async function getConsultationById(consultationId: string): Promise<AppConsultationType | null> {
    try {
        const consultation = await prisma.consultation.findUnique({
            where: {id: consultationId},
            include: { user: {select: {id: true, email: true}}, doctor: true, prescription: { select: { id: true } } },
        });
        if (!consultation) return null;
        return {
            ...consultation,
            scheduledTime: consultation.scheduledTime.toISOString(),
            createdAt: consultation.createdAt.toISOString(),
            updatedAt: consultation.updatedAt.toISOString(),
            status: consultation.status as AppConsultationStatus,
            prescriptionId: consultation.prescription?.id || null,
        };
    } catch (error) {
        console.error("Database Error: Failed to fetch consultation by ID:", error);
        return null;
    }
}

export async function updateConsultationStatusInDb(
  consultationId: string,
  newStatus: AppConsultationStatus
): Promise<AppConsultationType | null> {
  try {
    const updatedConsultation = await prisma.consultation.update({
      where: { id: consultationId },
      data: { status: newStatus as PrismaConsultationStatus },
      include: { user: { select: { id: true, email: true } }, doctor: true, prescription: { select: { id: true } } },
    });
    return {
      ...updatedConsultation,
      scheduledTime: updatedConsultation.scheduledTime.toISOString(),
      createdAt: updatedConsultation.createdAt.toISOString(),
      updatedAt: updatedConsultation.updatedAt.toISOString(),
      status: updatedConsultation.status as AppConsultationStatus,
      prescriptionId: updatedConsultation.prescription?.id || null,
    };
  } catch (error) {
    console.error(`Database Error: Failed to update status for consultation ${consultationId}:`, error);
    return null;
  }
}


export async function createPrescriptionInDb(
  consultationId: string,
  doctorId: string,
  userId: string,
  items: Array<{ medicineId: string; dosage: string; duration: string; quantity: number; notes?: string }>,
  generalNotes?: string
): Promise<AppPrescriptionType | null> {
  try {
    const prescription = await prisma.prescription.create({
      data: {
        consultationId,
        doctorId,
        userId,
        notes: generalNotes,
        items: {
          create: items.map(item => ({
            medicineId: item.medicineId,
            dosage: item.dosage,
            duration: item.duration,
            quantity: item.quantity,
            notes: item.notes,
          })),
        },
      },
      include: {
        doctor: true,
        user: {select: {id: true, email: true}},
        items: { include: { medicine: true } }, // Include full medicine details for each item
      },
    });

    // After creating prescription, update consultation status to 'Completed'
    // and ensure prescriptionId is linked (though Prisma handles relation, explicit update is fine for status)
    await prisma.consultation.update({
        where: { id: consultationId },
        data: { 
            status: 'Completed' as PrismaConsultationStatus,
            // prescriptionId: prescription.id // This is automatically handled by the relation
        },
    });


    return {
      id: prescription.id,
      consultationId: prescription.consultationId,
      doctorId: prescription.doctorId,
      doctorName: prescription.doctor.name, // From included doctor
      userId: prescription.userId,
      patientEmail: prescription.user.email, // From included user
      issueDate: prescription.issueDate.toISOString(),
      notes: prescription.notes,
      items: prescription.items.map(item => ({
        // Map from Prisma's PrescriptionItem & Medicine to PrescriptionItemDetails
        id: item.medicine.id, // Medicine ID
        name: item.medicine.name,
        price: Number(item.medicine.price),
        manufacturer: item.medicine.manufacturer,
        description: item.medicine.description,
        imageUrl: item.medicine.imageUrl,
        stock: item.medicine.stock,
        dosage: item.dosage,
        duration: item.duration,
        quantityPrescribed: item.quantity,
        notes: item.notes,
      })),
    };
  } catch (error) {
    console.error("Database Error: Failed to create prescription:", error);
    return null;
  }
}

export async function getPrescriptionById(prescriptionId: string): Promise<AppPrescriptionType | null> {
  try {
    const prescription = await prisma.prescription.findUnique({
      where: { id: prescriptionId },
      include: {
        doctor: true,
        user: {select: {id: true, email: true}},
        items: { include: { medicine: true } },
      },
    });
    if (!prescription) return null;

    return {
      id: prescription.id,
      consultationId: prescription.consultationId,
      doctorId: prescription.doctorId,
      doctorName: prescription.doctor.name,
      userId: prescription.userId,
      patientEmail: prescription.user.email,
      issueDate: prescription.issueDate.toISOString(),
      notes: prescription.notes,
      items: prescription.items.map(item => ({
        id: item.medicine.id,
        name: item.medicine.name,
        price: Number(item.medicine.price),
        manufacturer: item.medicine.manufacturer,
        description: item.medicine.description,
        imageUrl: item.medicine.imageUrl,
        stock: item.medicine.stock,
        dosage: item.dosage,
        duration: item.duration,
        quantityPrescribed: item.quantity,
        notes: item.notes,
      })),
    };
  } catch (error) {
    console.error("Database Error: Failed to fetch prescription by ID:", error);
    return null;
  }
}

    