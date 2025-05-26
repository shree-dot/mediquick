
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { SearchIcon, XIcon } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useEffect } from "react";

const searchSchema = z.object({
  query: z.string().max(100, "Search query is too long."),
});

type SearchFormValues = z.infer<typeof searchSchema>;

export function MedicineSearchBar() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentSearchQuery = searchParams.get("search") || "";

  const form = useForm<SearchFormValues>({
    resolver: zodResolver(searchSchema),
    defaultValues: {
      query: currentSearchQuery,
    },
  });

  useEffect(() => {
    // Sync form with URL query param if it changes (e.g. browser back/forward)
    form.setValue("query", currentSearchQuery);
  }, [currentSearchQuery, form]);

  function onSubmit(data: SearchFormValues) {
    const params = new URLSearchParams(searchParams.toString());
    if (data.query.trim()) {
      params.set("search", data.query.trim());
    } else {
      params.delete("search");
    }
    router.push(`/?${params.toString()}`);
  }

  function clearSearch() {
    form.setValue("query", "");
    const params = new URLSearchParams(searchParams.toString());
    params.delete("search");
    router.push(`/?${params.toString()}`);
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="flex items-center gap-2 w-full max-w-2xl mx-auto my-4">
        <div className="relative flex-grow">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground pointer-events-none" />
          <FormField
            control={form.control}
            name="query"
            render={({ field }) => (
              <FormItem className="w-full">
                <FormControl>
                  <Input
                    type="search"
                    placeholder="Search for medicines, e.g., Paracetamol..."
                    className="w-full pl-10 pr-10 py-2 rounded-lg border h-11"
                    {...field}
                  />
                </FormControl>
                <FormMessage className="absolute text-xs -bottom-5 left-0" />
              </FormItem>
            )}
          />
          {form.watch("query") && (
             <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-10 top-1/2 -translate-y-1/2 h-7 w-7 text-muted-foreground hover:text-foreground"
              onClick={clearSearch}
              aria-label="Clear search"
            >
              <XIcon className="h-4 w-4" />
            </Button>
          )}
        </div>
        <Button type="submit" className="h-11 bg-primary hover:bg-primary/90 text-primary-foreground shrink-0">
          <SearchIcon className="h-5 w-5 sm:mr-2" />
          <span className="hidden sm:inline">Search</span>
        </Button>
      </form>
    </Form>
  );
}
