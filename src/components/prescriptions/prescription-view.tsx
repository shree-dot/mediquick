
"use client";

import type { Prescription, CartItem } from "@/types";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FileText, ShoppingCart, Download, Printer } from "lucide-react";
import { format } from "date-fns";
import { useCart } from "@/contexts/cart-context";
import { toast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";

interface PrescriptionViewProps {
  prescription: Prescription;
}

export function PrescriptionView({ prescription }: PrescriptionViewProps) {
  const { dispatch: cartDispatch } = useCart();
  const router = useRouter();

  const handleAddAllToCart = () => {
    let itemsAddedCount = 0;
    prescription.items.forEach(item => {
      // We need to transform PrescriptionItemDetails to CartItem format
      // Primarily, this means ensuring 'quantity' refers to the amount to add to cart.
      // The prescription.quantity is the prescribed amount, which is what we want for the cart.
      const cartItem: CartItem = {
        id: item.id,
        name: item.name,
        price: item.price,
        manufacturer: item.manufacturer,
        description: item.description,
        imageUrl: item.imageUrl,
        stock: item.stock, // Current stock
        quantity: item.quantityPrescribed, // Use the prescribed quantity for the cart
      };
      if (cartItem.stock >= cartItem.quantity) {
        // Dispatch ADD_ITEM multiple times or adjust reducer to handle quantity directly
        for(let i = 0; i < cartItem.quantity; i++) {
            cartDispatch({ type: 'ADD_ITEM', payload: { ...cartItem, quantity: 1} }); // Add one by one
        }
        itemsAddedCount++;
      } else if (cartItem.stock > 0) {
         for(let i = 0; i < cartItem.stock; i++) { // Add available stock
            cartDispatch({ type: 'ADD_ITEM', payload: { ...cartItem, quantity: 1} });
        }
        toast({
            title: `Partial Add: ${item.name}`,
            description: `Only ${item.stock} units added due to stock limits. Prescribed: ${cartItem.quantity}.`,
            variant: "default"
        });
        itemsAddedCount++; // Still count as an attempt
      } else {
        toast({
            title: `Out of Stock: ${item.name}`,
            description: `This item is currently out of stock.`,
            variant: "destructive"
        });
      }
    });

    if (itemsAddedCount > 0) {
        toast({
            title: "Items Added to Cart",
            description: "Successfully added available prescribed medicines to your cart. Please review cart before checkout.",
        });
        router.push('/cart');
    } else if (prescription.items.length > 0) {
         toast({
            title: "No Items Added",
            description: "None of the prescribed medicines could be added to cart due to stock issues.",
            variant: "destructive"
        });
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <Card className="shadow-xl max-w-4xl mx-auto">
      <CardHeader className="bg-primary/10">
        <div className="flex flex-col sm:flex-row justify-between items-start">
            <div>
                <CardTitle className="text-3xl flex items-center text-primary">
                <FileText className="mr-3 h-8 w-8" /> Prescription Details
                </CardTitle>
                <CardDescription className="mt-1">
                Prescription ID: {prescription.id}
                </CardDescription>
            </div>
            <div className="text-sm text-muted-foreground mt-2 sm:mt-0 sm:text-right">
                <p><strong>Issued by:</strong> Dr. {prescription.doctorName}</p>
                <p><strong>Issue Date:</strong> {format(new Date(prescription.issueDate), "PPP")}</p>
                <p><strong>Patient:</strong> {prescription.patientEmail}</p>
            </div>
        </div>
      </CardHeader>
      <CardContent className="pt-6">
        <h3 className="text-xl font-semibold mb-3">Prescribed Medicines</h3>
        {prescription.items.length > 0 ? (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Medicine</TableHead>
                  <TableHead>Dosage</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead>Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {prescription.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                        <div className="font-medium">{item.name}</div>
                        <div className="text-xs text-muted-foreground">{item.manufacturer}</div>
                    </TableCell>
                    <TableCell>{item.dosage}</TableCell>
                    <TableCell>{item.duration}</TableCell>
                    <TableCell className="text-right">{item.quantityPrescribed}</TableCell>
                    <TableCell>{item.notes || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <p className="text-muted-foreground">No medicines listed on this prescription.</p>
        )}

        {prescription.notes && (
          <div className="mt-6">
            <h4 className="text-lg font-semibold mb-1">Doctor's General Notes:</h4>
            <p className="text-muted-foreground p-3 bg-muted/30 rounded-md whitespace-pre-wrap">
              {prescription.notes}
            </p>
          </div>
        )}
      </CardContent>
      <CardFooter className="flex flex-col sm:flex-row justify-between items-center gap-3 pt-6 border-t">
        <div className="flex gap-2">
            <Button variant="outline" onClick={handlePrint}>
                <Printer className="mr-2 h-4 w-4" /> Print
            </Button>
            {/* <Button variant="outline"> <Download className="mr-2 h-4 w-4" /> Download PDF </Button> */}
        </div>
        {prescription.items.length > 0 && (
            <Button onClick={handleAddAllToCart} className="bg-accent hover:bg-accent/90 text-accent-foreground">
            <ShoppingCart className="mr-2 h-4 w-4" /> Add All to Cart
            </Button>
        )}
      </CardFooter>
    </Card>
  );
}
