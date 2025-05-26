"use client";

import Link from 'next/link';
import { ShoppingCart, Pill, ListOrdered, Activity } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AppLogo } from '@/components/icons/app-logo';
import { useCart } from '@/contexts/cart-context';
import { Badge } from "@/components/ui/badge";

export function SiteHeader() {
  const { itemCount } = useCart();

  const navItems = [
    { href: '/', label: 'Medicines', icon: Pill },
    { href: '/health-checker', label: 'Health Checker', icon: Activity },
    { href: '/orders', label: 'My Orders', icon: ListOrdered },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center">
        <Link href="/" className="mr-6 flex items-center space-x-2">
          <AppLogo />
        </Link>
        <nav className="flex flex-1 items-center space-x-4 lg:space-x-6">
          {navItems.map((item) => (
            <Button key={item.label} variant="ghost" asChild className="text-sm font-medium text-muted-foreground hover:text-foreground">
              <Link href={item.href}>
                <item.icon className="mr-2 h-4 w-4" />
                {item.label}
              </Link>
            </Button>
          ))}
        </nav>
        <div className="flex items-center space-x-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/cart" aria-label="Shopping Cart" className="relative">
              <ShoppingCart className="h-5 w-5" />
              {itemCount > 0 && (
                <Badge variant="destructive" className="absolute -top-1.5 -right-1.5 h-4 w-4 flex items-center justify-center rounded-full p-0 text-[10px]">
                  {itemCount}
                </Badge>
              )}
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
