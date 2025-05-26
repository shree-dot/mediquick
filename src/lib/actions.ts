
"use server";

import type { CartItem, Order as AppOrderType, ShippingDetails as AppShippingDetails } from "@/types";
import { z } from "zod";
import { createOrderInDb } from "./data"; // Import the Prisma-backed function for creating orders
import { healthChecker as callHealthCheckerAI } from "@/ai/flows/health-checker"; // For healthCheckAction

const ShippingDetailsSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  phone: z.string().regex(/^\d{10}$/, "Phone number must be 10 digits"),
  email: z.string().email("Invalid email address"),
  address: z.string().min(5, "Address must be at least 5 characters"),
  city: z.string().min(2, "City must be at least 2 characters"),
  state: z.string().min(2, "State must be at least 2 characters"),
  pinCode: z.string().regex(/^\d{6}$/, "PIN code must be 6 digits"),
});

// This type is inferred from the Zod schema and matches your AppShippingDetails structure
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

  // Use the validated data which conforms to AppShippingDetails
  const shippingDetails: AppShippingDetails = validationResult.data;

  try {
    // Call the function to create the order in the database using Prisma
    const orderFromDb = await createOrderInDb(cartItems, shippingDetails);

    if (!orderFromDb) {
      // If order creation in DB failed (createOrderInDb returned null)
      return { success: false, errors: [{ path: ["database"], message: "Could not save order. Please try again.", code: "custom" }] };
    }

    // The 'orderFromDb' object is now the one created in and fetched from the database,
    // formatted as AppOrderType.
    // The client-side code (CheckoutPageClient) will use this returned 'order' object
    // for the confirmation page, without needing to call a separate localStorage save function.
    return { success: true, order: orderFromDb };

  } catch (error) {
    // This catch is for unexpected errors within the action itself,
    // though createOrderInDb should handle its own specific database errors.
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

    