
"use server";

import type { CartItem, ShippingDetails, Order } from "@/types";
import { generateOrderObject } from "./data"; // Changed from submitOrder
import { healthChecker as callHealthCheckerAI } from "@/ai/flows/health-checker";
import { z } from "zod";
// Removed: import { redirect } from "next/navigation"; // Not used directly for localStorage flow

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
): Promise<{ success: boolean; order?: Order; errors?: z.ZodIssue[] }> { // Return full Order object
  const rawFormData = Object.fromEntries(formData.entries());
  const validationResult = ShippingDetailsSchema.safeParse(rawFormData);

  if (!validationResult.success) {
    return { success: false, errors: validationResult.error.issues };
  }

  if (!cartItems || cartItems.length === 0) {
    return { success: false, errors: [{ path: ["cart"], message: "Cart is empty", code: "custom" }] };
  }

  const shippingDetails: ShippingDetails = validationResult.data;

  try {
    // Generate the order object. Saving to localStorage will happen client-side.
    const order = generateOrderObject(cartItems, shippingDetails);
    
    // Simulate some server processing delay if needed, e.g. with a Promise and setTimeout
    // For this example, we assume order generation is quick.

    return { success: true, order: order }; // Return the full order object
  } catch (error) {
    console.error("Order generation failed:", error);
    return { success: false, errors: [{ path: ["general"], message: "Failed to process order. Please try again.", code: "custom" }] };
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
