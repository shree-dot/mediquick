"use client";

import Image from 'next/image';
import type { Medicine } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useCart } from '@/contexts/cart-context';
import { toast } from "@/hooks/use-toast";
import { ShoppingCartIcon, DollarSignIcon, PackageIcon, InfoIcon } from 'lucide-react';

interface MedicineCardProps {
  medicine: Medicine;
}

export function MedicineCard({ medicine }: MedicineCardProps) {
  const { dispatch } = useCart();

  const handleAddToCart = () => {
    dispatch({ type: 'ADD_ITEM', payload: medicine });
    toast({
      title: `${medicine.name} added to cart`,
      description: "You can adjust quantity in your cart.",
      variant: "default",
    });
  };

  return (
    <Card className="flex flex-col overflow-hidden h-full shadow-lg hover:shadow-xl transition-shadow duration-300 rounded-lg">
      <CardHeader className="p-4">
        <div className="relative w-full h-48 mb-4 rounded-md overflow-hidden">
          <Image
            src={medicine.imageUrl}
            alt={medicine.name}
            layout="fill"
            objectFit="cover"
            data-ai-hint="medicine product"
          />
        </div>
        <CardTitle className="text-lg font-semibold">{medicine.name}</CardTitle>
        <CardDescription className="text-sm text-muted-foreground flex items-center">
          <PackageIcon className="h-4 w-4 mr-1" /> {medicine.manufacturer}
        </CardDescription>
      </CardHeader>
      <CardContent className="p-4 flex-grow">
        <p className="text-sm text-foreground/80 mb-2 flex items-start">
          <InfoIcon className="h-4 w-4 mr-1 mt-0.5 shrink-0" />
          {medicine.description}
        </p>
        <div className="flex items-center text-lg font-bold text-primary">
          <DollarSignIcon className="h-5 w-5 mr-1" /> {medicine.price.toFixed(2)}
        </div>
      </CardContent>
      <CardFooter className="p-4 border-t">
        <Button onClick={handleAddToCart} className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">
          <ShoppingCartIcon className="mr-2 h-4 w-4" /> Add to Cart
        </Button>
      </CardFooter>
    </Card>
  );
}
