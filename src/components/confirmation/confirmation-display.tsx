
"use client";

import type { Order } from '@/types';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { CheckCircle2, Package, User, MapPin, CalendarDays, Receipt } from 'lucide-react';
import { useEffect } from 'react';


interface ConfirmationDisplayProps {
  order: Order;
}

function OrderItemSummary({ item }: { item: Order['items'][0] }) {
  return (
    <div className="flex justify-between items-start py-2 border-b last:border-b-0">
      <div>
        <p className="font-medium">{item.name}</p>
        <p className="text-xs text-muted-foreground">Qty: {item.quantity} &bull; Price: ₹{item.price.toFixed(2)}</p>
      </div>
      <p className="font-semibold">₹{(item.price * item.quantity).toFixed(2)}</p>
    </div>
  );
}

export function ConfirmationDisplay({ order }: ConfirmationDisplayProps) {
  
  useEffect(() => {
    // Set document title on the client side after component mounts
    if (order) {
      document.title = `Order ${order.id} Confirmed - MediQuick`;
    } else {
      // This case should ideally be handled by the parent Server Component
      document.title = `Order Confirmation - MediQuick`;
    }
  }, [order]);

  // The Server Component (page.tsx) should handle the case where the order is not found.
  // This component assumes `order` prop is valid.
  if (!order) {
    // Fallback, though ideally Server Component handles this.
    return <p>Loading order details or order not found...</p>;
  }

  return (
    <div className="max-w-2xl mx-auto">
      <Card className="shadow-xl">
        <CardHeader className="bg-accent/20 p-6 rounded-t-lg">
          <div className="flex items-center space-x-3">
            <CheckCircle2 className="h-12 w-12 text-accent-foreground stroke-[hsl(var(--accent))] fill-accent/30" />
            <div>
              <CardTitle className="text-3xl text-accent-foreground">Order Confirmed!</CardTitle>
              <CardDescription className="text-accent-foreground/80">Thank you for your purchase, {order.shippingDetails.name}.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6 space-y-6">
          <div className="space-y-1">
            <h3 className="font-semibold text-lg flex items-center"><Receipt className="mr-2 h-5 w-5 text-primary" />Order Details</h3>
            <p className="text-sm text-muted-foreground"><strong>Order ID:</strong> {order.id}</p>
            <p className="text-sm text-muted-foreground flex items-center"><CalendarDays className="mr-2 h-4 w-4" /><strong>Order Date:</strong> {new Date(order.orderDate).toLocaleDateString()}</p>
            <p className="text-sm text-muted-foreground flex items-center"><Package className="mr-2 h-4 w-4" /><strong>Status:</strong> <span className="font-medium text-primary">{order.status}</span></p>
          </div>

          <div className="space-y-1">
            <h3 className="font-semibold text-lg flex items-center"><User className="mr-2 h-5 w-5 text-primary" />Shipping Information</h3>
            <p className="text-sm text-muted-foreground">{order.shippingDetails.name}</p>
            <p className="text-sm text-muted-foreground">{order.shippingDetails.email} &bull; {order.shippingDetails.phone}</p>
            <p className="text-sm text-muted-foreground flex items-start"><MapPin className="mr-2 h-4 w-4 mt-0.5 shrink-0" />{order.shippingDetails.address}, {order.shippingDetails.city}, {order.shippingDetails.state} - {order.shippingDetails.pinCode}</p>
          </div>
          
          <div>
            <h3 className="font-semibold text-lg mb-2">Items Ordered</h3>
            <div className="border rounded-md p-4 space-y-2 bg-muted/20">
              {order.items.map(item => <OrderItemSummary key={item.id} item={item} />)}
            </div>
          </div>

          <div className="text-right mt-4">
            <p className="text-lg font-bold">Total Amount: <span className="text-primary">₹{order.totalAmount.toFixed(2)}</span></p>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col sm:flex-row justify-between items-center p-6 bg-muted/30 rounded-b-lg gap-4">
          <p className="text-xs text-muted-foreground text-center sm:text-left">An email confirmation has been sent to {order.shippingDetails.email}.</p>
          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <Link href="/orders">View Order History</Link>
            </Button>
            <Button asChild>
              <Link href="/">Continue Shopping</Link>
            </Button>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
