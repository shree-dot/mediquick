
"use client";

import Link from 'next/link';
import { ShoppingCart, Pill, ListOrdered, Activity, LogIn, LogOut, UserCircle, BarChart3, Stethoscope, LibraryBig } from 'lucide-react'; // Added Stethoscope, LibraryBig
import { Button } from '@/components/ui/button';
import { AppLogo } from '@/components/icons/app-logo';
import { useCart } from '@/contexts/cart-context';
import { useAuth } from '@/contexts/auth-context';
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export function SiteHeader() {
  const { itemCount } = useCart();
  const { currentUser, logout, isLoading } = useAuth();

  const navItems = [
    { href: '/', label: 'Medicines', icon: Pill },
    { href: '/doctors', label: 'Doctors', icon: Stethoscope }, // New Doctors link
    { href: '/health-checker', label: 'Health Checker', icon: Activity },
    { href: '/insights', label: 'Insights', icon: BarChart3 },
  ];

  if (currentUser) {
    // Insert user-specific links after 'Medicines'
    const userSpecificLinks = [
      { href: '/my-consultations', label: 'My Consultations', icon: LibraryBig }, // New Consultations link
      { href: '/orders', label: 'My Orders', icon: ListOrdered },
    ];
    navItems.splice(2, 0, ...userSpecificLinks); 
  }


  const getInitials = (email: string | undefined) => {
    if (!email) return "?";
    return email.substring(0, 2).toUpperCase();
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center">
        <Link href="/" className="mr-6 flex items-center space-x-2">
          <AppLogo />
        </Link>
        <nav className="flex flex-1 items-center space-x-0.5 sm:space-x-1 lg:space-x-2">
          {navItems.map((item) => (
            <Button key={item.label} variant="ghost" asChild className="text-xs sm:text-sm font-medium text-muted-foreground hover:text-foreground px-1.5 sm:px-2 md:px-3 py-1 h-auto">
              <Link href={item.href} className="flex items-center">
                <item.icon className="mr-1 sm:mr-1.5 h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">{item.label}</span>
                <span className="sm:hidden" aria-label={item.label}></span>
              </Link>
            </Button>
          ))}
        </nav>
        <div className="flex items-center space-x-3">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/cart" aria-label="Shopping Cart" className="relative">
              <ShoppingCart className="h-5 w-5" />
              {itemCount > 0 && (
                <Badge variant="destructive" className="absolute -top-1.5 -right-1.5 h-4 min-w-[1rem] px-1 flex items-center justify-center rounded-full text-[10px]">
                  {itemCount}
                </Badge>
              )}
            </Link>
          </Button>
          {isLoading ? (
            <div className="h-8 w-20 animate-pulse bg-muted rounded-md"></div>
          ) : currentUser ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                      {getInitials(currentUser.email)}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">My Account</p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {currentUser.email}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} className="cursor-pointer">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button variant="ghost" asChild className="text-sm font-medium text-muted-foreground hover:text-foreground">
              <Link href="/login">
                <LogIn className="mr-2 h-4 w-4" />
                Login
              </Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
