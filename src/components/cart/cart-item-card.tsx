
"use client";

import type { CartItem } from '@/types';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCart } from '@/contexts/cart-context';
import { XIcon, PlusIcon, MinusIcon } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface CartItemCardProps {
  item: CartItem;
}

export function CartItemCard({ item }: CartItemCardProps) {
  const { dispatch } = useCart();

  const handleQuantityChange = (newQuantity: number) => {
    if (newQuantity < 1) {
      dispatch({ type: 'REMOVE_ITEM', payload: { id: item.id } });
      toast({ title: `${item.name} removed from cart.`, variant: "destructive" });
    } else if (newQuantity > item.stock) {
        toast({ title: `Only ${item.stock} units of ${item.name} available.`, variant: "destructive"});
        dispatch({ type: 'UPDATE_QUANTITY', payload: { id: item.id, quantity: item.stock } });
    }
    else {
      dispatch({ type: 'UPDATE_QUANTITY', payload: { id: item.id, quantity: newQuantity } });
    }
  };

  const handleRemoveItem = () => {
    dispatch({ type: 'REMOVE_ITEM', payload: { id: item.id } });
    toast({ title: `${item.name} removed from cart.`, variant: "destructive" });
  };

  return (
    <div className="flex items-center space-x-4 p-4 border rounded-lg shadow-sm bg-card">
      <div className="relative w-20 h-20 rounded-md overflow-hidden shrink-0">
        <Image
          src={item.imageUrl}
          alt={item.name}
          layout="fill"
          objectFit="cover"
          data-ai-hint="medicine product small"
        />
      </div>
      <div className="flex-grow">
        <h3 className="font-semibold text-card-foreground">{item.name}</h3>
        <p className="text-sm text-muted-foreground">Unit Price: ₹{item.price.toFixed(2)}</p>
        <p className="text-sm text-muted-foreground">In Stock: {item.stock}</p>
      </div>
      <div className="flex items-center space-x-2 shrink-0">
        <Button variant="outline" size="icon" onClick={() => handleQuantityChange(item.quantity - 1)} aria-label="Decrease quantity">
          <MinusIcon className="h-4 w-4" />
        </Button>
        <Input
          type="number"
          value={item.quantity}
          onChange={(e) => handleQuantityChange(parseInt(e.target.value, 10))}
          className="w-16 h-9 text-center"
          min="1"
          max={item.stock}
          aria-label="Item quantity"
        />
        <Button variant="outline" size="icon" onClick={() => handleQuantityChange(item.quantity + 1)} aria-label="Increase quantity" disabled={item.quantity >= item.stock}>
          <PlusIcon className="h-4 w-4" />
        </Button>
      </div>
      <p className="font-semibold w-24 text-right text-card-foreground">₹{(item.price * item.quantity).toFixed(2)}</p>
      <Button variant="ghost" size="icon" onClick={handleRemoveItem} aria-label="Remove item">
        <XIcon className="h-5 w-5 text-destructive" />
      </Button>
    </div>
  );
}
