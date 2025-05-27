
"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from '@/components/ui/button';
import { Loader2, TrendingUp, Aperture, PackageSearch, UserCog, ShoppingBag } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import {
  getAllMedicinesAction,
  getBestSellingMedicinesAction,
  getProductAffinityAction,
  getDoctorActivityReportAction,
  getOrderStatusDistributionAction,
} from '@/lib/actions';
import type {
  Medicine,
  BestSellingMedicineReportItem,
  ProductAffinityReportItem,
  DoctorActivityReportItem,
  OrderStatusDistributionItem,
  Order as AppOrderType,
} from '@/types';
import Image from 'next/image';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip, // Renamed to avoid conflict with ShadCN Tooltip
  Legend,
  ResponsiveContainer
} from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartStyle, ChartLegend, ChartLegendContent } from '@/components/ui/chart';
import type { ChartConfig } from '@/components/ui/chart';


export function InsightsPageClient() {
  const [activeTab, setActiveTab] = useState("best-sellers");
  const [bestSellers, setBestSellers] = useState<BestSellingMedicineReportItem[]>([]);
  const [affinityResults, setAffinityResults] = useState<ProductAffinityReportItem[]>([]);
  const [doctorActivity, setDoctorActivity] = useState<DoctorActivityReportItem[]>([]);
  const [orderStatusDistribution, setOrderStatusDistribution] = useState<OrderStatusDistributionItem[]>([]);
  const [allMedicines, setAllMedicines] = useState<Medicine[]>([]);
  const [selectedMedicineForAffinity, setSelectedMedicineForAffinity] = useState<string>("");

  const [isLoadingBestSellers, setIsLoadingBestSellers] = useState(false);
  const [isLoadingAffinity, setIsLoadingAffinity] = useState(false);
  const [isLoadingAllMedicines, setIsLoadingAllMedicines] = useState(false);
  const [isLoadingDoctorActivity, setIsLoadingDoctorActivity] = useState(false);
  const [isLoadingOrderStatusDistribution, setIsLoadingOrderStatusDistribution] = useState(false);

  const fetchBestSellers = useCallback(async () => {
    setIsLoadingBestSellers(true);
    const result = await getBestSellingMedicinesAction(10);
    if (result.success && result.data) {
      setBestSellers(result.data);
    } else {
      toast({ title: "Error", description: result.error || "Could not fetch best sellers.", variant: "destructive" });
    }
    setIsLoadingBestSellers(false);
  }, []);

  const fetchAllMedicines = useCallback(async () => {
    setIsLoadingAllMedicines(true);
    const result = await getAllMedicinesAction();
    if (result.success && result.data) {
      setAllMedicines(result.data);
    } else {
      toast({ title: "Error", description: result.error || "Could not fetch medicines list.", variant: "destructive" });
    }
    setIsLoadingAllMedicines(false);
  }, []);

  const fetchProductAffinity = useCallback(async () => {
    if (!selectedMedicineForAffinity) return;
    setIsLoadingAffinity(true);
    setAffinityResults([]);
    const result = await getProductAffinityAction(selectedMedicineForAffinity, 5);
    if (result.success && result.data) {
      setAffinityResults(result.data);
    } else {
      toast({ title: "Error", description: result.error || "Could not fetch product affinity.", variant: "destructive" });
    }
    setIsLoadingAffinity(false);
  }, [selectedMedicineForAffinity]);

  const fetchDoctorActivity = useCallback(async () => {
    setIsLoadingDoctorActivity(true);
    const result = await getDoctorActivityReportAction();
    if (result.success && result.data) {
      setDoctorActivity(result.data);
    } else {
      toast({ title: "Error", description: result.error || "Could not fetch doctor activity.", variant: "destructive" });
    }
    setIsLoadingDoctorActivity(false);
  }, []);

  const fetchOrderStatusDistribution = useCallback(async () => {
    setIsLoadingOrderStatusDistribution(true);
    const result = await getOrderStatusDistributionAction();
    if (result.success && result.data) {
      setOrderStatusDistribution(result.data);
    } else {
      toast({ title: "Error", description: result.error || "Could not fetch order status distribution.", variant: "destructive" });
    }
    setIsLoadingOrderStatusDistribution(false);
  }, []);

  useEffect(() => {
    if (activeTab === "best-sellers") {
      fetchBestSellers();
    } else if (activeTab === "product-affinity") {
      if (allMedicines.length === 0) {
        fetchAllMedicines();
      }
      // if (selectedMedicineForAffinity) { // Fetch only when button is clicked
      //   fetchProductAffinity();
      // }
    } else if (activeTab === "doctor-activity") {
      fetchDoctorActivity();
    } else if (activeTab === "order-overview") {
      fetchOrderStatusDistribution();
    }
  }, [activeTab, fetchBestSellers, fetchAllMedicines, fetchProductAffinity, fetchDoctorActivity, fetchOrderStatusDistribution, allMedicines.length]);

  const handleAffinityMedicineChange = (value: string) => {
    setSelectedMedicineForAffinity(value);
    // Automatically fetch when selection changes, or keep button click based
    // For now, let's require button click
  };

  const orderStatusChartConfig = useMemo(() => {
    const config: ChartConfig = {};
    const colors: Record<AppOrderType['status'], string> = {
      Pending: "hsl(var(--chart-1))", // Use theme colors
      Shipped: "hsl(var(--chart-2))",
      Delivered: "hsl(var(--chart-3))",
      Cancelled: "hsl(var(--chart-4))",
    };
    (Object.keys(colors) as AppOrderType['status'][]).forEach(status => {
      config[status] = {
        label: status.replace(/([A-Z])/g, ' $1').trim(), // Add space before capital letters
        color: colors[status],
      };
    });
    return config;
  }, []);


  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold tracking-tight">MediQuick Insights</h1>
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-1 sm:grid-cols-2 md:grid-cols-4 md:w-auto md:max-w-[calc(100%-2rem)]">
          <TabsTrigger value="best-sellers">
            <TrendingUp className="mr-2 h-4 w-4" /> Best Sellers
          </TabsTrigger>
          <TabsTrigger value="product-affinity">
            <Aperture className="mr-2 h-4 w-4" /> Product Affinity
          </TabsTrigger>
          <TabsTrigger value="doctor-activity">
            <UserCog className="mr-2 h-4 w-4" /> Doctor Activity
          </TabsTrigger>
          <TabsTrigger value="order-overview">
            <ShoppingBag className="mr-2 h-4 w-4" /> Order Overview
          </TabsTrigger>
        </TabsList>

        <TabsContent value="best-sellers">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-xl">Top 10 Best-Selling Medicines</CardTitle>
              <CardDescription>Medicines ranked by total quantity sold.</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingBestSellers ? (
                <div className="flex justify-center items-center py-10">
                  <Loader2 className="h-10 w-10 animate-spin text-primary" />
                </div>
              ) : bestSellers.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[80px]">Image</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Manufacturer</TableHead>
                      <TableHead className="text-right">Quantity Sold</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bestSellers.map((item) => (
                      <TableRow key={item.medicineId}>
                        <TableCell>
                          <div className="relative h-12 w-12 rounded-md overflow-hidden border">
                            <Image src={item.imageUrl || `https://placehold.co/80x80.png`} alt={item.name} layout="fill" objectFit="cover" data-ai-hint="medicine product thumbnail" />
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell>{item.manufacturer}</TableCell>
                        <TableCell className="text-right font-semibold">{item.totalQuantitySold}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                 <p className="text-center text-muted-foreground py-10">No sales data available to determine best sellers.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="product-affinity">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-xl">Product Affinity Analysis</CardTitle>
              <CardDescription>Discover which medicines are frequently purchased together.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <Select onValueChange={handleAffinityMedicineChange} value={selectedMedicineForAffinity} disabled={isLoadingAllMedicines}>
                  <SelectTrigger className="w-full sm:w-[300px]">
                    <SelectValue placeholder={isLoadingAllMedicines ? "Loading medicines..." : "Select a medicine..."} />
                  </SelectTrigger>
                  <SelectContent>
                    {allMedicines.map((med) => (
                      <SelectItem key={med.id} value={med.id}>{med.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button onClick={fetchProductAffinity} disabled={!selectedMedicineForAffinity || isLoadingAffinity}>
                  {isLoadingAffinity ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PackageSearch className="mr-2 h-4 w-4" />}
                  Find Related Products
                </Button>
              </div>

              {isLoadingAffinity && (
                <div className="flex justify-center items-center py-10">
                  <Loader2 className="h-10 w-10 animate-spin text-primary" />
                </div>
              )}

              {!isLoadingAffinity && selectedMedicineForAffinity && affinityResults.length === 0 && (
                <p className="text-center text-muted-foreground py-10">No significant co-purchase data found for the selected medicine, or it's often bought alone.</p>
              )}

              {!isLoadingAffinity && affinityResults.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold mb-3">
                    Top products frequently bought with <span className="text-primary">{allMedicines.find(m=>m.id === selectedMedicineForAffinity)?.name || 'selected medicine'}</span>:
                  </h3>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[80px]">Image</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead className="text-right">Co-Purchase Count</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {affinityResults.map((item) => (
                        <TableRow key={item.medicineId}>
                           <TableCell>
                            <div className="relative h-12 w-12 rounded-md overflow-hidden border">
                                <Image src={item.imageUrl || `https://placehold.co/80x80.png`} alt={item.name} layout="fill" objectFit="cover" data-ai-hint="medicine product thumbnail"/>
                            </div>
                           </TableCell>
                          <TableCell className="font-medium">{item.name}</TableCell>
                          <TableCell className="text-right font-semibold">{item.coPurchaseCount}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="doctor-activity">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-xl">Doctor Activity &amp; Performance</CardTitle>
              <CardDescription>Overview of doctor consultations and prescription rates.</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingDoctorActivity ? (
                <div className="flex justify-center items-center py-10">
                  <Loader2 className="h-10 w-10 animate-spin text-primary" />
                </div>
              ) : doctorActivity.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Doctor Name</TableHead>
                      <TableHead>Specialty</TableHead>
                      <TableHead className="text-right">Total Consultations</TableHead>
                      <TableHead className="text-right">Completed Consultations</TableHead>
                      <TableHead className="text-right">Prescriptions Written</TableHead>
                      <TableHead className="text-right">Prescription Rate (%)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {doctorActivity.map((doc) => (
                      <TableRow key={doc.doctorId}>
                        <TableCell className="font-medium">{doc.doctorName}</TableCell>
                        <TableCell>{doc.doctorSpecialty}</TableCell>
                        <TableCell className="text-right">{doc.totalConsultations}</TableCell>
                        <TableCell className="text-right">{doc.completedConsultations}</TableCell>
                        <TableCell className="text-right">{doc.prescriptionsWritten}</TableCell>
                        <TableCell className="text-right font-semibold">{doc.prescriptionRate}%</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                 <p className="text-center text-muted-foreground py-10">No doctor activity data available.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="order-overview">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-xl">Order Status Distribution</CardTitle>
              <CardDescription>Current breakdown of orders by status.</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingOrderStatusDistribution ? (
                <div className="flex justify-center items-center py-10">
                  <Loader2 className="h-10 w-10 animate-spin text-primary" />
                </div>
              ) : orderStatusDistribution.length > 0 ? (
                <ChartContainer config={orderStatusChartConfig} className="min-h-[300px] w-full">
                  <BarChart
                    accessibilityLayer
                    data={orderStatusDistribution}
                    margin={{ top: 20, right: 20, left: 0, bottom: 5 }}
                  >
                    <CartesianGrid vertical={false} />
                    <XAxis
                      dataKey="status"
                      tickLine={false}
                      tickMargin={10}
                      axisLine={false}
                      tickFormatter={(value) => orderStatusChartConfig[value]?.label || value}
                    />
                    <YAxis allowDecimals={false} />
                    <ChartTooltip
                        cursor={false}
                        content={<ChartTooltipContent indicator="dot" />}
                    />
                     <ChartLegend content={<ChartLegendContent />} />
                    <Bar dataKey="count" radius={4}>
                      {orderStatusDistribution.map((entry) => (
                        <div key={entry.status} style={{ backgroundColor: orderStatusChartConfig[entry.status]?.color }} />
                      ))}
                    </Bar>
                  </BarChart>
                </ChartContainer>
              ) : (
                 <p className="text-center text-muted-foreground py-10">No order data available to display status distribution.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

      </Tabs>
    </div>
  );
}
