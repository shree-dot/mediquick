
"use client";

import { useCart } from '@/contexts/cart-context';
import { CartItemCard } from './cart-item-card';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { ShoppingCart } from 'lucide-react';

export function CartPageClient() {
  const { state, totalPrice, itemCount } = useCart();

  if (itemCount === 0) {
    return (
      <div className="text-center py-12">
        <ShoppingCart className="mx-auto h-24 w-24 text-muted-foreground mb-6" />
        <h2 className="text-2xl font-semibold mb-4">Your Cart is Empty</h2>
        <p className="text-muted-foreground mb-6">Looks like you haven't added any medicines yet.</p>
        <Button asChild>
          <Link href="/">Continue Shopping</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="grid md:grid-cols-3 gap-8">
      <div className="md:col-span-2 space-y-4">
        <h1 className="text-3xl font-bold">Your Shopping Cart</h1>
        {state.items.map(item => (
          <CartItemCard key={item.id} item={item} />
        ))}
      </div>
      <Card className="md:col-span-1 sticky top-24 self-start shadow-lg">
        <CardHeader>
          <CardTitle>Order Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex justify-between">
            <span>Subtotal ({itemCount} items)</span>
            <span>₹{totalPrice.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>Shipping</span>
            <span className="text-green-600">FREE</span>
          </div>
          <hr className="my-2"/>
          <div className="flex justify-between font-bold text-lg">
            <span>Total</span>
            <span>₹{totalPrice.toFixed(2)}</span>
          </div>
        </CardContent>
        <CardFooter>
          <Button asChild className="w-full text-lg py-6 bg-accent hover:bg-accent/90 text-accent-foreground">
            <Link href="/checkout">Proceed to Checkout</Link>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
