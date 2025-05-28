
import type {
  Medicine,
  Order as AppOrderType,
  CartItem,
  ShippingDetails as AppShippingDetails,
  BestSellingMedicineReportItem,
  ProductAffinityReportItem,
  Doctor as AppDoctorType,
  Consultation as AppConsultationType,
  ConsultationStatus as AppConsultationStatus,
  Prescription as AppPrescriptionType,
  DoctorActivityReportItem,
  OrderStatusDistributionItem,
} from '@/types';
import prisma from '@/lib/db';
import type { User, OrderStatus as PrismaOrderStatus, Prisma, ConsultationStatus as PrismaConsultationStatus, Doctor } from '@prisma/client';

// Custom Error for User Not Found
export class UserNotFoundError extends Error {
  constructor(message = "User not found for the provided ID.") {
    super(message);
    this.name = "UserNotFoundError";
  }
}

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
      // Basic case-sensitive search for MySQL without changing collation
      // mode: "insensitive" is not supported by default in MySQL with Prisma
      whereClause.OR = [
        { name: { contains: term /* mode: 'insensitive' */ } },
        { description: { contains: term } },
        { manufacturer: { contains: term } },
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
// Helper to map Prisma Order to Application Order Type
function mapPrismaOrderToAppOrderType(
  prismaOrder: Prisma.OrderGetPayload<{
    include: {
      items: { include: { medicine: true } };
      user?: { select: { id: true, email: true } };
      prescription?: { select: { id: true } };
    };
  }>
): AppOrderType {
  if (!prismaOrder) return null as unknown as AppOrderType; // Should not happen if called with valid data
  return {
    id: prismaOrder.id,
    userId: prismaOrder.userId,
    user: prismaOrder.user ? { id: prismaOrder.user.id, email: prismaOrder.user.email } : undefined,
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
      id: orderItem.medicine.id, // Medicine ID
      name: orderItem.medicine.name,
      price: Number(orderItem.price), // Price at time of purchase from OrderItem
      manufacturer: orderItem.medicine.manufacturer,
      description: orderItem.medicine.description,
      imageUrl: orderItem.medicine.imageUrl,
      stock: orderItem.medicine.stock, // Current stock from Medicine table
      quantity: orderItem.quantity,
    })),
    prescriptionId: prismaOrder.prescription?.id || null,
  };
}


export async function createOrderInDb(
  cartItems: CartItem[],
  shippingDetails: AppShippingDetails,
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
        // Ensure the prescription exists before trying to connect
        const prescriptionExists = await tx.prescription.findUnique({ where: { id: prescriptionId } });
        if (!prescriptionExists) {
          throw new Error(`Prescription with ID ${prescriptionId} not found.`);
        }
        orderData.prescription = { connect: { id: prescriptionId } };
      }


      const order = await tx.order.create({ data: orderData });

      const orderItemsData = cartItems.map(item => ({
        orderId: order.id,
        medicineId: item.id,
        quantity: item.quantity,
        price: item.price, // Price at time of purchase
      }));

      await tx.orderItem.createMany({ data: orderItemsData });

      return tx.order.findUnique({
        where: { id: order.id },
        include: {
          items: { include: { medicine: true } },
          user: { select: { id: true, email: true } },
          prescription: { select: { id: true } },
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
      if (whereClause.AND) {
         if (Array.isArray(whereClause.AND)) {
            whereClause.AND.push({ OR: searchConditions });
        } else {
            // If AND is not an array, it's a single object. We need to make it an array.
            whereClause.AND = [whereClause.AND as Prisma.OrderWhereInput, { OR: searchConditions }];
        }
      } else if (Object.keys(whereClause).length > 0 && !whereClause.userId && !whereClause.OR){
         // This case might be tricky if whereClause already has other top-level filters.
         // It's generally safer to build up AND clauses consistently.
         // For now, assuming if whereClause has keys, it's likely just userId or it's empty.
         // If it has other keys, they might be overwritten by OR or need to be combined with AND.
         // Let's ensure AND is used if there's already a userId.
         if(whereClause.userId){
            whereClause.AND = [{OR: searchConditions}];
         } else {
            whereClause.OR = searchConditions;
         }
      } else {
        // If whereClause is empty, OR is fine.
        whereClause.OR = searchConditions;
      }
    }

    const ordersFromDb = await prisma.order.findMany({
      where: whereClause,
      orderBy: { orderDate: 'desc' },
      include: {
        items: { include: { medicine: true } },
        user: { select: { id: true, email: true } },
        prescription: { select: { id: true } },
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
        user: { select: { id: true, email: true } },
        prescription: { select: { id: true } },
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
      data: { status: newStatus as PrismaOrderStatus },
      include: {
        items: { include: { medicine: true } },
        user: { select: { id: true, email: true } },
        prescription: { select: { id: true } },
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
        imageUrl: medicineDetails?.imageUrl || `https://placehold.co/80x80.png`,
        totalQuantitySold: item._sum.quantity || 0,
      };
    }).sort((a, b) => b.totalQuantitySold - a.totalQuantitySold);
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
      include: { items: { include: { medicine: {select: {id: true, name: true, imageUrl: true}} } } }, // Include medicine details for items
    });

    if (ordersWithTargetMedicine.length === 0) return [];

    const coPurchasedCounts: Record<string, { name: string; imageUrl?: string; count: number }> = {};

    ordersWithTargetMedicine.forEach(order => {
      // Check if the order has more than one distinct item to be considered for co-purchase
      const distinctItemsInOrder = new Set(order.items.map(item => item.medicineId));
      if (distinctItemsInOrder.size <= 1) return; // Skip if only target medicine or no other items

      order.items.forEach(item => {
        if (item.medicineId !== targetMedicineId) { // If it's not the target medicine itself
          if (!coPurchasedCounts[item.medicineId]) {
            coPurchasedCounts[item.medicineId] = { name: item.medicine.name, imageUrl: item.medicine.imageUrl || undefined, count: 0 };
          }
          coPurchasedCounts[item.medicineId].count++;
        }
      });
    });

    return Object.entries(coPurchasedCounts)
      .map(([medicineId, data]) => ({
        medicineId,
        name: data.name,
        imageUrl: data.imageUrl || `https://placehold.co/80x80.png`,
        coPurchaseCount: data.count,
      }))
      .sort((a, b) => b.coPurchaseCount - a.coPurchaseCount)
      .slice(0, limit);
  } catch (error) {
    console.error("Database Error: Failed to fetch product affinity:", error);
    return [];
  }
}

export async function getDoctorActivityReport(): Promise<DoctorActivityReportItem[]> {
  try {
    const doctorsWithConsultations = await prisma.doctor.findMany({
      select: {
        id: true,
        name: true,
        specialty: true,
        consultations: { // Eager load consultations
          select: {
            status: true,
            prescription: { // Eager load linked prescription (just its ID is enough to check existence)
              select: {
                id: true,
              },
            },
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    if (doctorsWithConsultations.length === 0) return [];

    return doctorsWithConsultations.map(doctor => {
      const totalConsultations = doctor.consultations.length;
      
      const completedConsultations = doctor.consultations.filter(
        c => c.status === 'Completed'
      ).length;
      
      // A prescription is written if c.prescription is not null (i.e., the relation exists)
      const prescriptionsWritten = doctor.consultations.filter(
        c => c.status === 'Completed' && c.prescription 
      ).length;
      
      const prescriptionRate = completedConsultations > 0
        ? parseFloat(((prescriptionsWritten / completedConsultations) * 100).toFixed(1))
        : 0;

      return {
        doctorId: doctor.id,
        doctorName: doctor.name,
        doctorSpecialty: doctor.specialty,
        totalConsultations: totalConsultations,
        completedConsultations: completedConsultations,
        prescriptionsWritten: prescriptionsWritten,
        prescriptionRate: prescriptionRate,
      };
    });

  } catch (error) {
    console.error("Database Error: Failed to fetch doctor activity report:", error);
    return [];
  }
}

export async function getOrderStatusDistribution(): Promise<OrderStatusDistributionItem[]> {
  try {
    const result = await prisma.order.groupBy({
      by: ['status'],
      _count: {
        id: true, // Using 'id' for count, can be any non-nullable field or _all
      },
      orderBy: {
        _count: {
          id: 'desc', // Order by count descending
        },
      },
    });
    return result.map(item => ({
      status: item.status as AppOrderType['status'], // Cast Prisma status to your app's OrderStatus type
      count: item._count.id,
    }));
  } catch (error) {
    console.error("Database Error: Failed to fetch order status distribution:", error);
    return [];
  }
}


// --- Doctor & Consultation Data Functions ---
export async function getAllDoctors(): Promise<AppDoctorType[]> {
  try {
    const doctors = await prisma.doctor.findMany({
      orderBy: { name: 'asc' },
    });
    return doctors.map(doc => ({ ...doc })); // Simple mapping if types are identical
  } catch (error) {
    console.error("Database Error: Failed to fetch doctors:", error);
    return [];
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
      throw new UserNotFoundError(`User with ID ${userId} not found. Cannot schedule consultation.`);
    }
    const doctorExists = await prisma.doctor.findUnique({ where: { id: doctorId } });
     if (!doctorExists) {
      // This case should ideally be prevented by UI, but good to have a check
      throw new Error(`Doctor with ID ${doctorId} not found. Cannot schedule consultation.`);
    }

    const consultation = await prisma.consultation.create({
      data: {
        userId,
        doctorId,
        scheduledTime,
        status: 'Scheduled' as PrismaConsultationStatus, // Ensure this matches your enum
      },
      include: { user: {select: {id: true, email: true}}, doctor: true, prescription: {select: {id: true}} },
    });
    return {
      ...consultation,
      scheduledTime: consultation.scheduledTime.toISOString(),
      createdAt: consultation.createdAt.toISOString(),
      updatedAt: consultation.updatedAt.toISOString(),
      status: consultation.status as AppConsultationStatus, // Cast to app type
      user: consultation.user ? { id: consultation.user.id, email: consultation.user.email } : undefined,
      prescriptionId: consultation.prescription?.id || null,
    };
  } catch (error) {
    if (error instanceof UserNotFoundError) {
      console.warn(error.message); // Log warning, action layer will handle user-facing error
      throw error; // Re-throw for action layer to catch
    }
    console.error("Database Error: Failed to schedule consultation:", error);
    return null; // Or throw a more generic error
  }
}

export async function getUserConsultations(userId: string): Promise<AppConsultationType[]> {
  try {
    const consultations = await prisma.consultation.findMany({
      where: { userId },
      orderBy: { scheduledTime: 'desc' },
      include: { user: {select: {id: true, email: true}}, doctor: true, prescription: { select: { id: true } } },
    });
    return consultations.map(c => ({
      ...c,
      scheduledTime: c.scheduledTime.toISOString(),
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
      status: c.status as AppConsultationStatus,
      user: c.user ? { id: c.user.id, email: c.user.email } : undefined,
      prescriptionId: c.prescription?.id || null,
    }));
  } catch (error) {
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
            user: consultation.user ? { id: consultation.user.id, email: consultation.user.email } : undefined,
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
      data: { status: newStatus as PrismaConsultationStatus }, // Cast to Prisma type
      include: { user: { select: { id: true, email: true } }, doctor: true, prescription: { select: { id: true } } },
    });
    return {
      ...updatedConsultation,
      scheduledTime: updatedConsultation.scheduledTime.toISOString(),
      createdAt: updatedConsultation.createdAt.toISOString(),
      updatedAt: updatedConsultation.updatedAt.toISOString(),
      status: updatedConsultation.status as AppConsultationStatus,
      user: updatedConsultation.user ? { id: updatedConsultation.user.id, email: updatedConsultation.user.email } : undefined,
      prescriptionId: updatedConsultation.prescription?.id || null,
    };
  } catch (error) {
    console.error(`Database Error: Failed to update status for consultation ${consultationId}:`, error);
    return null;
  }
}

// --- Prescription Data Functions ---
export async function createPrescriptionInDb(
  consultationId: string,
  doctorId: string,
  userId: string,
  items: Array<{ medicineId: string; dosage: string; duration: string; quantity: number; notes?: string }>,
  generalNotes?: string
): Promise<AppPrescriptionType | null> {
  try {
    // Transaction to create prescription and update consultation status
    const newPrescriptionData = await prisma.$transaction(async (tx) => {
      const prescription = await tx.prescription.create({
        data: {
          consultationId,
          doctorId,
          userId,
          issueDate: new Date(),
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
          items: { include: { medicine: true } },
        },
      });

      // Update the consultation status to 'Completed'
      await tx.consultation.update({
        where: { id: consultationId },
        data: {
            status: 'Completed' as PrismaConsultationStatus, // Ensure status is 'Completed'
            // prescriptionId: prescription.id, // This direct link is not on Consultation model based on latest schema
        },
      });
      return prescription;
    });

    return {
      id: newPrescriptionData.id,
      consultationId: newPrescriptionData.consultationId,
      doctorId: newPrescriptionData.doctorId,
      doctorName: newPrescriptionData.doctor.name, // From included doctor
      userId: newPrescriptionData.userId,
      patientEmail: newPrescriptionData.user.email, // From included user
      issueDate: newPrescriptionData.issueDate.toISOString(),
      notes: newPrescriptionData.notes,
      items: newPrescriptionData.items.map(item => ({
        id: item.medicine.id, // This is medicineId
        name: item.medicine.name,
        price: Number(item.medicine.price),
        manufacturer: item.medicine.manufacturer,
        description: item.medicine.description,
        imageUrl: item.medicine.imageUrl,
        stock: item.medicine.stock,
        // Prescription specific fields:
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
        id: item.medicine.id, // This is medicineId
        name: item.medicine.name,
        price: Number(item.medicine.price),
        manufacturer: item.medicine.manufacturer,
        description: item.medicine.description,
        imageUrl: item.medicine.imageUrl,
        stock: item.medicine.stock,
        dosage: item.dosage,
        duration: item.duration,
        quantityPrescribed: item.quantity, // This is the quantity from PrescriptionItem
        notes: item.notes,
      })),
    };
  } catch (error) {
    console.error("Database Error: Failed to fetch prescription by ID:", error);
    return null;
  }
}

    