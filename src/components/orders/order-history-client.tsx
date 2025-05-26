
"use client";

import type { Order } from '@/types';
import { OrderSummaryCard } from './order-summary-card';
import React, { useEffect, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import Link from 'next/link';
import { ListOrdered, Loader2, UserCircle, Search, XIcon } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { getUserOrdersAction } from '@/lib/actions';
import { toast } from '@/hooks/use-toast';

export function OrderHistoryClient() {
  const { currentUser, isLoading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");

  // Debounce search term
  useEffect(() => {
    const timerId = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 500); // 500ms delay
    return () => {
      clearTimeout(timerId);
    };
  }, [searchTerm]);

  const fetchOrders = useCallback(async (currentSearchTerm: string) => {
    if (currentUser) {
      setLoading(true);
      const result = await getUserOrdersAction(currentUser.id, currentSearchTerm);
      if (result.success && result.orders) {
        setOrders(result.orders.sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime()));
      } else {
        toast({ title: "Error fetching orders", description: result.error || "Could not load your order history.", variant: "destructive" });
        setOrders([]);
      }
      setLoading(false);
    } else {
      setOrders([]);
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (!authLoading) {
      fetchOrders(debouncedSearchTerm);
    }
  }, [currentUser, authLoading, fetchOrders, debouncedSearchTerm]);

  const handleOrderStatusUpdate = (updatedOrder: Order) => {
    setOrders(prevOrders =>
      prevOrders.map(o => (o.id === updatedOrder.id ? updatedOrder : o))
                .sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime())
    );
  };

  const handleClearSearch = () => {
    setSearchTerm("");
  };

  if (authLoading || (loading && currentUser && !debouncedSearchTerm && searchTerm === "")) {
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

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <h1 className="text-3xl font-bold">Your Order History</h1>
        <div className="relative w-full sm:w-auto sm:min-w-[300px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground pointer-events-none" />
          <Input
            type="text"
            placeholder="Search orders (ID, name, email, medicine)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 pr-10 w-full h-11"
            aria-label="Search orders"
          />
          {searchTerm && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 text-muted-foreground hover:text-foreground"
              onClick={handleClearSearch}
              aria-label="Clear search"
            >
              <XIcon className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {loading && (
        <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="h-10 w-10 animate-spin text-primary mb-3" />
            <p className="text-muted-foreground">Searching orders...</p>
        </div>
      )}

      {!loading && orders.length === 0 && (
        <div className="text-center py-12">
          <ListOrdered className="mx-auto h-24 w-24 text-muted-foreground mb-6" />
          <h2 className="text-2xl font-semibold mb-4">
            {debouncedSearchTerm ? "No Orders Found" : "No Orders Yet"}
          </h2>
          <p className="text-muted-foreground mb-6">
            {debouncedSearchTerm 
              ? `Your search for "${debouncedSearchTerm}" did not match any orders.`
              : "You haven't placed any orders. Start shopping to see them here!"}
          </p>
          <Button asChild>
            <Link href="/">Start Shopping</Link>
          </Button>
        </div>
      )}

      {!loading && orders.length > 0 && (
        <div className="space-y-6">
          {orders.map(order => (
            <OrderSummaryCard
              key={order.id}
              order={order}
              onStatusChange={handleOrderStatusUpdate}
            />
          ))}
        </div>
      )}
    </div>
  );
}
