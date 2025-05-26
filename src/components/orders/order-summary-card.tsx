import type { Order } from '@/types';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Package, CalendarDays, Receipt, DollarSign, InfoIcon } from 'lucide-react';
import Image from 'next/image';

interface OrderSummaryCardProps {
  order: Order;
}

export function OrderSummaryCard({ order }: OrderSummaryCardProps) {
  const getStatusVariant = (status: Order['status']): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case 'Delivered': return 'default'; // 'default' uses primary color, which might be too strong. 'outline' with green text could be better. For now, using default for success.
      case 'Shipped': return 'secondary';
      case 'Pending': return 'outline';
      case 'Cancelled': return 'destructive';
      default: return 'outline';
    }
  };
  
  const statusColorClass = (status: Order['status']): string => {
    switch (status) {
      case 'Delivered': return 'text-green-600 border-green-600';
      case 'Shipped': return 'text-blue-600 border-blue-600';
      case 'Pending': return 'text-yellow-600 border-yellow-600';
      case 'Cancelled': return 'text-red-600 border-red-600';
      default: return 'text-muted-foreground border-muted-foreground';
    }
  }


  return (
    <Card className="shadow-md hover:shadow-lg transition-shadow duration-300 rounded-lg">
      <CardHeader className="flex flex-row justify-between items-start gap-4 p-4">
        <div>
          <CardTitle className="text-lg flex items-center">
            <Receipt className="mr-2 h-5 w-5 text-primary" />
            Order ID: {order.id}
          </CardTitle>
          <CardDescription className="text-sm flex items-center mt-1">
            <CalendarDays className="mr-2 h-4 w-4" />
            {new Date(order.orderDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
          </CardDescription>
        </div>
        <Badge variant="outline" className={`font-semibold ${statusColorClass(order.status)}`}>
          <Package className="mr-1.5 h-3.5 w-3.5" />
          {order.status}
        </Badge>
      </CardHeader>
      <CardContent className="p-4 pt-0">
        <div className="mb-3">
          <h4 className="text-sm font-medium mb-1">Items:</h4>
          <div className="flex space-x-2 overflow-x-auto pb-2">
            {order.items.slice(0, 4).map(item => (
              <div key={item.id} className="shrink-0 w-16 h-16 relative rounded border bg-muted/20 overflow-hidden" title={`${item.name} (Qty: ${item.quantity})`}>
                 <Image src={item.imageUrl} alt={item.name} layout="fill" objectFit="cover" data-ai-hint="medicine product thumbnail" />
              </div>
            ))}
            {order.items.length > 4 && (
              <div className="shrink-0 w-16 h-16 flex items-center justify-center rounded border bg-muted text-xs text-muted-foreground">
                +{order.items.length - 4} more
              </div>
            )}
          </div>
        </div>
         <div className="text-sm text-muted-foreground">
          Shipped to: {order.shippingDetails.name}, {order.shippingDetails.city}
        </div>
      </CardContent>
      <CardFooter className="p-4 border-t flex justify-between items-center">
        <div className="flex items-center text-lg font-bold text-primary">
          <DollarSign className="mr-1 h-5 w-5" />
          {order.totalAmount.toFixed(2)}
        </div>
        {/* <Button variant="outline" size="sm">View Details</Button> Potentially link to a detailed order page */}
         <p className="text-xs text-muted-foreground">{order.items.length} item(s)</p>
      </CardFooter>
    </Card>
  );
}
