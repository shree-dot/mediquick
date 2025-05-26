
"use client";

import type { Order } from '@/types';
import { OrderSummaryCard } from './order-summary-card';
import { useEffect, useState } from 'react';
// Removed: import { getOrderHistory } from '@/lib/data'; // No longer needed for initial fetch
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ListOrdered, Loader2 } from 'lucide-react';

interface OrderHistoryClientProps {
  initialOrders: Order[]; // Prop to receive initial orders
}

export function OrderHistoryClient({ initialOrders }: OrderHistoryClientProps) {
  const [orders, setOrders] = useState<Order[]>(initialOrders); // Initialize with prop
  const [loading, setLoading] = useState(false); // No longer loading initially if data is passed

  // useEffect for fetching can be removed if initialOrders is always provided
  // and if there's no need for client-side re-fetching.
  // If client-side re-fetching is desired (e.g., after a certain interval or action),
  // you might keep a modified version of useEffect. For now, we rely on initial props.

  useEffect(() => {
    // Sort initial orders (if not already sorted by the server function)
    // The Prisma query in getOrderHistory already sorts by date descending.
    // This ensures client-side state matches that sort order if initialOrders is not sorted.
    const sortedInitialOrders = [...initialOrders].sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime());
    setOrders(sortedInitialOrders);
  }, [initialOrders]);


  const handleOrderStatusUpdate = (updatedOrder: Order) => {
    setOrders(prevOrders =>
      prevOrders.map(o => (o.id === updatedOrder.id ? updatedOrder : o))
                .sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime())
    );
  };

  // Removed initial loading state check as data comes via props
  // if (loading) { ... } 

  if (orders.length === 0) {
    return (
      <div className="text-center py-12">
        <ListOrdered className="mx-auto h-24 w-24 text-muted-foreground mb-6" />
        <h2 className="text-2xl font-semibold mb-4">No Orders Yet</h2>
        <p className="text-muted-foreground mb-6">You haven't placed any orders. Start shopping to see them here!</p>
        <Button asChild>
          <Link href="/">Start Shopping</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">Your Order History</h1>
      {loading && ( // Show loader if any subsequent client-side loading is implemented
         <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
            <p className="text-muted-foreground">Refreshing orders...</p>
        </div>
      )}
      <div className="space-y-6">
        {orders.map(order => (
          <OrderSummaryCard 
            key={order.id} 
            order={order} 
            onStatusChange={handleOrderStatusUpdate} 
          />
        ))}
      </div>
    </div>
  );
}
