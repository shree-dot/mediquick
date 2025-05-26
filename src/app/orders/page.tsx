
import { OrderHistoryClient } from '@/components/orders/order-history-client';

export const metadata = {
  title: 'My Orders - MediQuick',
};

// This page is now a simple container for the client component
// The client component will handle fetching orders based on auth state.
export default function OrdersPage() {
  return <OrderHistoryClient />;
}
