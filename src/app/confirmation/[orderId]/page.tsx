
import { getOrderById } from '@/lib/data';
import type { Order } from '@/types';
import { ConfirmationDisplay } from '@/components/confirmation/confirmation-display'; // New client component
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { notFound } from 'next/navigation';

// This is now a Server Component
export const metadata = {
  title: 'Order Confirmation - MediQuick', // Generic title, can be customized in generateMetadata
};

interface ConfirmationPageProps {
  params: { orderId: string };
}

// Optional: Dynamic metadata based on the order
// export async function generateMetadata({ params }: ConfirmationPageProps) {
//   const order = await getOrderById(params.orderId);
//   if (!order) {
//     return {
//       title: 'Order Not Found - MediQuick',
//     };
//   }
//   return {
//     title: `Order ${order.id} Confirmed - MediQuick`,
//   };
// }

export default async function ConfirmationPage({ params }: ConfirmationPageProps) {
  const order: Order | undefined = await getOrderById(params.orderId);

  if (!order) {
    // If order is not found by the server component,
    // you can render a "not found" state or use Next.js notFound()
    // notFound(); // This would render the nearest not-found.js file

    // Or render a custom message:
     return (
      <div className="text-center py-12">
        <h1 className="text-2xl font-semibold text-destructive">Order Not Found</h1>
        <p className="text-muted-foreground mt-2">We couldn't find an order with ID: {params.orderId}.</p>
        <Button asChild className="mt-6">
          <Link href="/">Go to Homepage</Link>
        </Button>
      </div>
    );
  }

  // Pass the fetched order to the client component for display
  return <ConfirmationDisplay order={order} />;
}

export const revalidate = 0; // Fetch fresh data on each request for dynamic order details.
