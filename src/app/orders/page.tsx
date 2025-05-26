
import { OrderHistoryClient } from '@/components/orders/order-history-client';
import { getOrderHistory } from '@/lib/data'; // Import the data fetching function
import type { Order } from '@/types';

export const metadata = {
  title: 'My Orders - MediQuick',
};

// This page is now a Server Component that fetches initial data
export default async function OrdersPage() {
  const initialOrders: Order[] = await getOrderHistory();
  return <OrderHistoryClient initialOrders={initialOrders} />;
}

export const revalidate = 0; // Or a specific time if you want caching with revalidation
// Using revalidate = 0 ensures data is fetched fresh on each request for this dynamic page.
