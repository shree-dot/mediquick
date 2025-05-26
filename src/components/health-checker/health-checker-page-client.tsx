"use client";

import { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { healthCheckAction } from '@/lib/actions';
import { toast } from '@/hooks/use-toast';
import { AlertCircle, CheckCircle, Loader2, PlusCircle, Trash2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const healthCheckerSchema = z.object({
  medicines: z.array(
    z.object({
      name: z.string().min(3, { message: "Medicine name must be at least 3 characters." })
    })
  ).min(1, { message: "Please add at least one medicine." })
});

type HealthCheckerFormValues = z.infer<typeof healthCheckerSchema>;

interface HealthCheckResult {
  warnings: string[];
  conflicts: string[];
}

export function HealthCheckerPageClient() {
  const [result, setResult] = useState<HealthCheckResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<HealthCheckerFormValues>({
    resolver: zodResolver(healthCheckerSchema),
    defaultValues: {
      medicines: [{ name: "" }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "medicines",
  });

  async function onSubmit(data: HealthCheckerFormValues) {
    setIsLoading(true);
    setResult(null);
    setError(null);

    const medicineNames = data.medicines.map(m => m.name);
    const response = await healthCheckAction(medicineNames);

    setIsLoading(false);

    if (response.success && response.data) {
      setResult(response.data);
      toast({ title: "Health Check Complete", description: "Review the warnings and conflicts below.", variant: "default" });
    } else {
      setError(response.error || "An unknown error occurred.");
      toast({ title: "Health Check Failed", description: response.error || "Please try again.", variant: "destructive" });
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <Card className="shadow-xl">
        <CardHeader>
          <CardTitle className="text-2xl flex items-center">
            <ShieldCheck className="mr-3 h-7 w-7 text-primary" /> AI Health Checker
          </CardTitle>
          <CardDescription>
            Enter the names of medicines to check for potential health warnings and drug interactions.
            This tool provides general information and is not a substitute for professional medical advice.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {fields.map((field, index) => (
                <FormField
                  key={field.id}
                  control={form.control}
                  name={`medicines.${index}.name`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className={index === 0 ? "sr-only" : ""}>
                        Medicine Name {index + 1}
                      </FormLabel>
                      <div className="flex items-center space-x-2">
                        <FormControl>
                          <Input placeholder={`e.g., Paracetamol`} {...field} />
                        </FormControl>
                        {fields.length > 1 && (
                          <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} aria-label="Remove medicine">
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        )}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ))}
              <div className="flex justify-between items-center">
                <Button type="button" variant="outline" onClick={() => append({ name: "" })}>
                  <PlusCircle className="mr-2 h-4 w-4" /> Add Medicine
                </Button>
                <Button type="submit" disabled={isLoading} className="bg-primary hover:bg-primary/90 text-primary-foreground">
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Check Health
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {result && (
        <Card className="mt-8 shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl">Health Check Results</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h3 className="font-semibold text-lg mb-2 flex items-center">
                <ShieldAlert className="mr-2 h-5 w-5 text-yellow-500" /> Potential Warnings
              </h3>
              {result.warnings.length > 0 ? (
                <ul className="list-disc list-inside space-y-1 text-sm bg-yellow-50 border border-yellow-200 p-4 rounded-md text-yellow-700">
                  {result.warnings.map((warning, i) => <li key={`warn-${i}`}>{warning}</li>)}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground p-4 bg-muted/30 rounded-md">No specific warnings identified based on the input.</p>
              )}
            </div>
            <div>
              <h3 className="font-semibold text-lg mb-2 flex items-center">
                <AlertCircle className="mr-2 h-5 w-5 text-red-500" /> Potential Conflicts
              </h3>
              {result.conflicts.length > 0 ? (
                <ul className="list-disc list-inside space-y-1 text-sm bg-red-50 border border-red-200 p-4 rounded-md text-red-700">
                  {result.conflicts.map((conflict, i) => <li key={`conf-${i}`}>{conflict}</li>)}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground p-4 bg-muted/30 rounded-md">No potential conflicts identified between the listed medicines.</p>
              )}
            </div>
          </CardContent>
          <CardFooter>
             <p className="text-xs text-muted-foreground italic">
                Disclaimer: This AI tool is for informational purposes only and does not constitute medical advice. Always consult with a healthcare professional for any health concerns or before making any decisions related to your health or treatment.
            </p>
          </CardFooter>
        </Card>
      )}
    </div>
  );
}
