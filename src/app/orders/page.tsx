import { OrderHistoryClient } from '@/components/orders/order-history-client';

export const metadata = {
  title: 'My Orders - MediQuick',
};

// This page uses client-side data fetching for orders stored in localStorage
// For server-rendered orders, you'd fetch data here.
export default function OrdersPage() {
  return <OrderHistoryClient />;
}
