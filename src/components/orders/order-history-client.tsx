
"use client";

import type { Order } from '@/types';
import { OrderSummaryCard } from './order-summary-card';
import { useEffect, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ListOrdered, Loader2, AlertTriangle, UserCircle } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { getUserOrdersAction } from '@/lib/actions';
import { toast } from '@/hooks/use-toast';

// No longer need initialOrders prop
// interface OrderHistoryClientProps {
//   initialOrders: Order[];
// }

export function OrderHistoryClient() {
  const { currentUser, isLoading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true); // Start with loading true

  const fetchOrders = useCallback(async () => {
    if (currentUser) {
      setLoading(true);
      const result = await getUserOrdersAction(currentUser.id);
      if (result.success && result.orders) {
        setOrders(result.orders.sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime()));
      } else {
        toast({ title: "Error fetching orders", description: result.error || "Could not load your order history.", variant: "destructive" });
        setOrders([]); // Clear orders on error
      }
      setLoading(false);
    } else {
      setOrders([]); // Clear orders if no user
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (!authLoading) { // Only fetch when auth state is resolved
        fetchOrders();
    }
  }, [currentUser, authLoading, fetchOrders]);

  const handleOrderStatusUpdate = (updatedOrder: Order) => {
    setOrders(prevOrders =>
      prevOrders.map(o => (o.id === updatedOrder.id ? updatedOrder : o))
                .sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime())
    );
  };

  if (authLoading || (loading && currentUser) ) {
     return (
        <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
            <p className="text-muted-foreground">Loading your orders...</p>
        </div>
      );
  }

  if (!currentUser) {
    return (
      <div className="text-center py-12">
        <UserCircle className="mx-auto h-24 w-24 text-muted-foreground mb-6" />
        <h2 className="text-2xl font-semibold mb-4">Please Login</h2>
        <p className="text-muted-foreground mb-6">Login to view your order history.</p>
        <Button asChild>
          <Link href="/login">Login</Link>
        </Button>
      </div>
    );
  }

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
