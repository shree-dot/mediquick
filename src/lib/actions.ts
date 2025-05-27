
"use server";

import type {
  CartItem,
  Order as AppOrderType,
  BestSellingMedicineReportItem,
  ProductAffinityReportItem,
  Medicine,
  Doctor as AppDoctorType,
  Consultation as AppConsultationType,
  ConsultationStatus as AppConsultationStatus,
  Prescription as AppPrescriptionType,
  DoctorActivityReportItem,
  OrderStatusDistributionItem,
} from "@/types";
import type { User, ShippingDetails as PrismaShippingDetails } from "@prisma/client"; // Import PrismaShippingDetails if it's a type/interface
import { z } from "zod";
import {
  createOrderInDb,
  updateOrderStatusInDb,
  findUserByEmailOrCreate,
  getOrderHistory as getOrderHistoryFromDb,
  getBestSellingMedicines as getBestSellingMedicinesFromDb,
  getProductAffinity as getProductAffinityFromDb,
  getMedicines as getAllMedicinesFromDb,
  getAllDoctors as getAllDoctorsFromDb,
  scheduleConsultationInDb,
  UserNotFoundError,
  getUserConsultations as getUserConsultationsFromDb,
  getConsultationById as getConsultationByIdFromDb,
  updateConsultationStatusInDb,
  createPrescriptionInDb,
  getPrescriptionById as getPrescriptionByIdFromDb,
  getDoctorActivityReport as getDoctorActivityReportFromDb,
  getOrderStatusDistribution as getOrderStatusDistributionFromDb,
} from "./data";
import { healthChecker as callHealthCheckerAI } from "@/ai/flows/health-checker";

// --- User Actions ---
export async function loginUserAction(email: string): Promise<{ success: boolean; user?: User; error?: string }> {
  if (!email) {
    return { success: false, error: "Email is required." };
  }
  try {
    const user = await findUserByEmailOrCreate(email);
    if (user) {
      return { success: true, user };
    }
    return { success: false, error: "Could not find or create user." };
  } catch (error) {
    console.error("Login Action Error:", error);
    return { success: false, error: "An unexpected error occurred during login." };
  }
}

// --- Order Actions ---
const ShippingDetailsSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  phone: z.string().regex(/^\d{10}$/, "Phone number must be 10 digits"),
  email: z.string().email("Invalid email address"),
  address: z.string().min(5, "Address must be at least 5 characters"),
  city: z.string().min(2, "City must be at least 2 characters"),
  state: z.string().min(2, "State must be at least 2 characters"),
  pinCode: z.string().regex(/^\d{6}$/, "PIN code must be 6 digits"),
});

type ValidatedShippingDetails = z.infer<typeof ShippingDetailsSchema>;

export async function placeOrderAction(
  cartItems: CartItem[],
  formData: FormData,
  userId?: string | null,
  prescriptionId?: string | null,
): Promise<{ success: boolean; order?: AppOrderType; errors?: z.ZodIssue[] }> {
  const rawFormData = Object.fromEntries(formData.entries());
  const validationResult = ShippingDetailsSchema.safeParse(rawFormData);

  if (!validationResult.success) {
    return { success: false, errors: validationResult.error.issues };
  }
  if (!cartItems || cartItems.length === 0) {
    return { success: false, errors: [{ path: ["cart"], message: "Cart is empty", code: "custom" }] };
  }
  const shippingDetails: ValidatedShippingDetails = validationResult.data;

  try {
    const orderFromDb = await createOrderInDb(cartItems, shippingDetails, userId, prescriptionId);
    if (!orderFromDb) {
      return { success: false, errors: [{ path: ["database"], message: "Could not save order to the database.", code: "custom" }] };
    }
    return { success: true, order: orderFromDb };
  } catch (error) {
    console.error("Order Placement Action Error:", error);
    return {
      success: false,
      errors: [{
        path: ["general"],
        message: "An unexpected error occurred while placing the order. Please try again.",
        code: "custom"
      }]
    };
  }
}

export async function updateOrderStatusAction(
  orderId: string,
  newStatus: AppOrderType['status']
): Promise<{ success: boolean; order?: AppOrderType; error?: string }> {
  if (!orderId || !newStatus) {
    return { success: false, error: "Order ID and new status are required." };
  }
  try {
    const updatedOrder = await updateOrderStatusInDb(orderId, newStatus);
    if (!updatedOrder) {
      return { success: false, error: `Failed to update order ${orderId}. Order not found or update failed.` };
    }
    return { success: true, order: updatedOrder };
  } catch (error) {
    console.error(`Error updating order status for ${orderId}:`, error);
    return { success: false, error: "An unexpected error occurred while updating order status." };
  }
}

export async function getUserOrdersAction(userId: string, searchTerm?: string): Promise<{ success: boolean; orders?: AppOrderType[]; error?: string }> {
  if (!userId) {
    return { success: false, error: "User ID is required." };
  }
  try {
    const orders = await getOrderHistoryFromDb(userId, searchTerm);
    return { success: true, orders };
  } catch (error) {
    console.error(`Error fetching orders for user ${userId}:`, error);
    return { success: false, error: "An unexpected error occurred while fetching orders." };
  }
}

// --- Health Checker Action ---
export async function healthCheckAction(
  medicineNames: string[]
): Promise<{ success: boolean; data?: { warnings: string[]; conflicts: string[] }; error?: string }> {
  if (!medicineNames || medicineNames.length === 0) {
    return { success: false, error: "Please provide at least one medicine name." };
  }
  try {
    const result = await callHealthCheckerAI({ orderContents: medicineNames });
    return { success: true, data: result };
  } catch (error) {
    console.error("Health check AI failed:", error);
    return { success: false, error: "Health check service is currently unavailable. Please try again later." };
  }
}

// --- Insights Actions ---
export async function getBestSellingMedicinesAction(limit?: number): Promise<{ success: boolean; data?: BestSellingMedicineReportItem[]; error?: string }> {
  try {
    const data = await getBestSellingMedicinesFromDb(limit);
    return { success: true, data };
  } catch (error) {
    console.error("Error fetching best-selling medicines:", error);
    return { success: false, error: "Failed to fetch best-selling medicines report." };
  }
}

export async function getProductAffinityAction(targetMedicineId: string, limit?: number): Promise<{ success: boolean; data?: ProductAffinityReportItem[]; error?: string }> {
  if (!targetMedicineId) {
    return { success: false, error: "Target medicine ID is required." };
  }
  try {
    const data = await getProductAffinityFromDb(targetMedicineId, limit);
    return { success: true, data };
  } catch (error) {
    console.error("Error fetching product affinity:", error);
    return { success: false, error: "Failed to fetch product affinity report." };
  }
}

export async function getAllMedicinesAction(): Promise<{ success: boolean; data?: Medicine[]; error?: string }> {
  try {
    const data = await getAllMedicinesFromDb(); // No search term means get all
    return { success: true, data };
  } catch (error) {
    console.error("Error fetching all medicines:", error);
    return { success: false, error: "Failed to fetch medicines list." };
  }
}

export async function getDoctorActivityReportAction(): Promise<{ success: boolean; data?: DoctorActivityReportItem[]; error?: string }> {
  try {
    const data = await getDoctorActivityReportFromDb();
    return { success: true, data };
  } catch (error) {
    console.error("Error fetching doctor activity report:", error);
    return { success: false, error: "Failed to fetch doctor activity report." };
  }
}

export async function getOrderStatusDistributionAction(): Promise<{ success: boolean; data?: OrderStatusDistributionItem[]; error?: string }> {
  try {
    const data = await getOrderStatusDistributionFromDb();
    return { success: true, data };
  } catch (error) {
    console.error("Error fetching order status distribution:", error);
    return { success: false, error: "Failed to fetch order status distribution." };
  }
}


// --- Doctor & Consultation Actions ---
export async function fetchAllDoctorsAction(): Promise<{ success: boolean; doctors?: AppDoctorType[]; error?: string }> {
  try {
    const doctors = await getAllDoctorsFromDb();
    return { success: true, doctors };
  } catch (error) {
    return { success: false, error: "Failed to fetch doctors." };
  }
}

export async function scheduleConsultationAction(
  userId: string,
  doctorId: string,
  scheduledTime: Date
): Promise<{ success: boolean; consultation?: AppConsultationType; error?: string }> {
  try {
    const consultation = await scheduleConsultationInDb(userId, doctorId, scheduledTime);
    if (!consultation) {
      return { success: false, error: "Failed to schedule consultation." };
    }
    return { success: true, consultation };
  } catch (error) {
     if (error instanceof UserNotFoundError) {
      return { success: false, error: "Login session error. Please log out and log in again to schedule." };
    }
    console.error("Scheduling Action Error:", error);
    return { success: false, error: "An error occurred while scheduling consultation." };
  }
}

export async function fetchUserConsultationsAction(userId: string): Promise<{ success: boolean; consultations?: AppConsultationType[]; error?: string }> {
  try {
    const consultations = await getUserConsultationsFromDb(userId);
    return { success: true, consultations };
  } catch (error) {
    return { success: false, error: "Failed to fetch user consultations." };
  }
}

export async function fetchConsultationDetailsAction(consultationId: string): Promise<{ success: boolean; consultation?: AppConsultationType; error?: string }> {
    try {
        const consultation = await getConsultationByIdFromDb(consultationId);
        if(!consultation) return {success: false, error: "Consultation not found."};
        return {success: true, consultation};
    } catch (error) {
        return { success: false, error: "Failed to fetch consultation details."};
    }
}

export async function updateConsultationStatusAction(
  consultationId: string,
  newStatus: AppConsultationStatus
): Promise<{ success: boolean; consultation?: AppConsultationType; error?: string }> {
  if (!consultationId || !newStatus) {
    return { success: false, error: "Consultation ID and new status are required." };
  }
  try {
    const updatedConsultation = await updateConsultationStatusInDb(consultationId, newStatus);
    if (!updatedConsultation) {
      return { success: false, error: `Failed to update consultation ${consultationId}. Consultation not found or update failed.` };
    }
    return { success: true, consultation: updatedConsultation };
  } catch (error) {
    console.error(`Error updating consultation status for ${consultationId}:`, error);
    return { success: false, error: "An unexpected error occurred while updating consultation status." };
  }
}


export async function createPrescriptionAction(
  consultationId: string,
  doctorId: string,
  userId: string,
  items: Array<{ medicineId: string; dosage: string; duration: string; quantity: number; notes?: string }>,
  generalNotes?: string
): Promise<{ success: boolean; prescription?: AppPrescriptionType; error?: string }> {
  try {
    if (!items || items.length === 0) {
      return { success: false, error: "At least one medicine must be prescribed." };
    }
    for (const item of items) {
      if (!item.medicineId || !item.dosage || !item.duration || item.quantity < 1) {
        return { success: false, error: "Invalid prescription item details provided." };
      }
    }

    const prescription = await createPrescriptionInDb(consultationId, doctorId, userId, items, generalNotes);
    if (!prescription) {
      return { success: false, error: "Failed to create prescription." };
    }
    return { success: true, prescription };
  } catch (error) {
    console.error("Create Prescription Action Error:", error);
    return { success: false, error: "An error occurred while creating prescription." };
  }
}

export async function fetchPrescriptionDetailsAction(prescriptionId: string): Promise<{ success: boolean; prescription?: AppPrescriptionType; error?: string }> {
    try {
        const prescription = await getPrescriptionByIdFromDb(prescriptionId);
        if(!prescription) return {success: false, error: "Prescription not found."};
        return {success: true, prescription};
    } catch (error) {
        return { success: false, error: "Failed to fetch prescription details."};
    }
}
