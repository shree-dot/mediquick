
"use server";

import type { CartItem, Order as AppOrderType, ShippingDetails as AppShippingDetails } from "@/types";
import { z } from "zod";
import { createOrderInDb, updateOrderStatus as updateOrderStatusInDb } from "./data"; // Renamed import for clarity
import { healthChecker as callHealthCheckerAI } from "@/ai/flows/health-checker";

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
  formData: FormData
): Promise<{ success: boolean; order?: AppOrderType; errors?: z.ZodIssue[] }> {
  const rawFormData = Object.fromEntries(formData.entries());
  const validationResult = ShippingDetailsSchema.safeParse(rawFormData);

  if (!validationResult.success) {
    return { success: false, errors: validationResult.error.issues };
  }

  if (!cartItems || cartItems.length === 0) {
    return { success: false, errors: [{ path: ["cart"], message: "Cart is empty", code: "custom" }] };
  }

  const shippingDetails: AppShippingDetails = validationResult.data;

  try {
    const orderFromDb = await createOrderInDb(cartItems, shippingDetails);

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
