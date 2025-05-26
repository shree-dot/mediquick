"use server";

import type { CartItem, ShippingDetails } from "@/types";
import { submitOrder as submitOrderToMockDb } from "./data";
import { healthChecker as callHealthCheckerAI } from "@/ai/flows/health-checker";
import { z } from "zod";
import { redirect } from "next/navigation";

const ShippingDetailsSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  phone: z.string().regex(/^\d{10}$/, "Phone number must be 10 digits"),
  email: z.string().email("Invalid email address"),
  address: z.string().min(5, "Address must be at least 5 characters"),
  city: z.string().min(2, "City must be at least 2 characters"),
  state: z.string().min(2, "State must be at least 2 characters"),
  pinCode: z.string().regex(/^\d{6}$/, "PIN code must be 6 digits"),
});

export async function placeOrderAction(
  cartItems: CartItem[],
  formData: FormData
): Promise<{ success: boolean; orderId?: string; errors?: z.ZodIssue[] }> {
  const rawFormData = Object.fromEntries(formData.entries());
  const validationResult = ShippingDetailsSchema.safeParse(rawFormData);

  if (!validationResult.success) {
    return { success: false, errors: validationResult.error.issues };
  }

  if (!cartItems || cartItems.length === 0) {
    // This should ideally be prevented client-side too
    return { success: false, errors: [{ path: ["cart"], message: "Cart is empty", code: "custom" }] };
  }

  const shippingDetails: ShippingDetails = validationResult.data;

  try {
    const order = await submitOrderToMockDb(cartItems, shippingDetails);
    // In a real app, you might clear the cart from server-side session or DB here
    // For now, client-side will clear its local storage cart.
    
    // redirect(`/confirmation/${order.id}`); // This would be ideal, but next/navigation redirect in server actions can be tricky with RSC.
    // Instead, we return success and orderId, and client handles navigation.
    return { success: true, orderId: order.id };
  } catch (error) {
    console.error("Order submission failed:", error);
    return { success: false, errors: [{ path: ["general"], message: "Failed to submit order. Please try again.", code: "custom" }] };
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
