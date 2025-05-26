
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from '@/components/ui/button';
import { Loader2, TrendingUp, Aperture, PackageSearch } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { getAllMedicinesAction, getBestSellingMedicinesAction, getProductAffinityAction } from '@/lib/actions';
import type { Medicine, BestSellingMedicineReportItem, ProductAffinityReportItem } from '@/types';
import Image from 'next/image';

export function InsightsPageClient() {
  const [activeTab, setActiveTab] = useState("best-sellers");
  const [bestSellers, setBestSellers] = useState<BestSellingMedicineReportItem[]>([]);
  const [affinityResults, setAffinityResults] = useState<ProductAffinityReportItem[]>([]);
  const [allMedicines, setAllMedicines] = useState<Medicine[]>([]);
  const [selectedMedicineForAffinity, setSelectedMedicineForAffinity] = useState<string>("");
  const [isLoadingBestSellers, setIsLoadingBestSellers] = useState(false);
  const [isLoadingAffinity, setIsLoadingAffinity] = useState(false);
  const [isLoadingAllMedicines, setIsLoadingAllMedicines] = useState(false);

  const fetchBestSellers = useCallback(async () => {
    setIsLoadingBestSellers(true);
    const result = await getBestSellingMedicinesAction(10); // Top 10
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
    setAffinityResults([]); // Clear previous results
    const result = await getProductAffinityAction(selectedMedicineForAffinity, 5); // Top 5
    if (result.success && result.data) {
      setAffinityResults(result.data);
    } else {
      toast({ title: "Error", description: result.error || "Could not fetch product affinity.", variant: "destructive" });
    }
    setIsLoadingAffinity(false);
  }, [selectedMedicineForAffinity]);

  useEffect(() => {
    if (activeTab === "best-sellers") {
      fetchBestSellers();
    } else if (activeTab === "product-affinity") {
      if (allMedicines.length === 0) {
        fetchAllMedicines();
      }
      if(selectedMedicineForAffinity) {
         fetchProductAffinity();
      }
    }
  }, [activeTab, fetchBestSellers, fetchAllMedicines, fetchProductAffinity, selectedMedicineForAffinity, allMedicines.length]);

  const handleAffinityMedicineChange = (value: string) => {
    setSelectedMedicineForAffinity(value);
  };

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold tracking-tight">MediQuick Insights</h1>
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:w-[400px]">
          <TabsTrigger value="best-sellers">
            <TrendingUp className="mr-2 h-4 w-4" /> Best Sellers
          </TabsTrigger>
          <TabsTrigger value="product-affinity">
            <Aperture className="mr-2 h-4 w-4" /> Product Affinity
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
      </Tabs>
    </div>
  );
}
