
"use client";

import type { Order } from '@/types';
import { OrderSummaryCard } from './order-summary-card';
import { useEffect, useState } from 'react';
import { getOrderHistory } from '@/lib/data';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ListOrdered, Loader2 } from 'lucide-react';

export function OrderHistoryClient() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchOrders() {
      setLoading(true);
      const fetchedOrders = await getOrderHistory();
      // Sort orders by date descending (newest first)
      fetchedOrders.sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime());
      setOrders(fetchedOrders);
      setLoading(false);
    }
    fetchOrders();
  }, []);

  const handleOrderStatusUpdate = (updatedOrder: Order) => {
    setOrders(prevOrders =>
      prevOrders.map(o => (o.id === updatedOrder.id ? updatedOrder : o))
                .sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime()) // Re-sort after update
    );
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading your order history...</p>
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
