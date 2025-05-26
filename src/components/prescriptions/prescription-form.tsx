
"use client";

import React, { useState } from 'react';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { PlusCircle, Trash2, Loader2, FileText } from 'lucide-react';
import type { Medicine } from '@/types';
import { createPrescriptionAction } from '@/lib/actions';
import { toast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

const prescriptionItemSchema = z.object({
  medicineId: z.string().min(1, "Medicine selection is required."),
  dosage: z.string().min(3, "Dosage is required (e.g., 1 tab twice a day)."),
  duration: z.string().min(3, "Duration is required (e.g., 7 days)."),
  quantity: z.coerce.number().min(1, "Quantity must be at least 1."),
  notes: z.string().optional(),
});

const prescriptionFormSchema = z.object({
  generalNotes: z.string().optional(),
  items: z.array(prescriptionItemSchema).min(1, "At least one medicine must be prescribed."),
});

type PrescriptionFormValues = z.infer<typeof prescriptionFormSchema>;

interface PrescriptionFormProps {
  consultationId: string;
  doctorId: string;
  patientId: string;
  availableMedicines: Medicine[];
}

export function PrescriptionForm({
  consultationId,
  doctorId,
  patientId,
  availableMedicines,
}: PrescriptionFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<PrescriptionFormValues>({
    resolver: zodResolver(prescriptionFormSchema),
    defaultValues: {
      items: [{ medicineId: '', dosage: '', duration: '', quantity: 1, notes: '' }],
      generalNotes: '',
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'items',
  });

  async function onSubmit(data: PrescriptionFormValues) {
    setIsLoading(true);
    const result = await createPrescriptionAction(
      consultationId,
      doctorId,
      patientId,
      data.items,
      data.generalNotes
    );
    setIsLoading(false);

    if (result.success && result.prescription) {
      toast({
        title: 'Prescription Created!',
        description: `Prescription ID: ${result.prescription.id} has been saved.`,
      });
      router.push(`/prescriptions/${result.prescription.id}`); // Redirect to view prescription
    } else {
      toast({
        title: 'Failed to Create Prescription',
        description: result.error || 'An unknown error occurred.',
        variant: 'destructive',
      });
    }
  }

  return (
    <Card className="shadow-xl">
      <CardHeader>
        <CardTitle className="text-2xl flex items-center">
          <FileText className="mr-3 h-7 w-7 text-primary" />
          New Prescription Details
        </CardTitle>
      </CardHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <CardContent className="space-y-6">
            {fields.map((field, index) => (
              <Card key={field.id} className="p-4 bg-muted/30">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                  <FormField
                    control={form.control}
                    name={`items.${index}.medicineId`}
                    render={({ field: controllerField }) => (
                      <FormItem className="lg:col-span-2">
                        <FormLabel>Medicine</FormLabel>
                        <Select onValueChange={controllerField.onChange} defaultValue={controllerField.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select medicine" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {availableMedicines.map((med) => (
                              <SelectItem key={med.id} value={med.id}>
                                {med.name} (Stock: {med.stock})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`items.${index}.quantity`}
                    render={({ field: controllerField }) => (
                      <FormItem>
                        <FormLabel>Quantity</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="e.g., 10" {...controllerField} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`items.${index}.dosage`}
                    render={({ field: controllerField }) => (
                      <FormItem>
                        <FormLabel>Dosage</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., 1 tab 2x daily" {...controllerField} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`items.${index}.duration`}
                    render={({ field: controllerField }) => (
                      <FormItem>
                        <FormLabel>Duration</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., 7 days" {...controllerField} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name={`items.${index}.notes`}
                  render={({ field: controllerField }) => (
                    <FormItem className="mt-4">
                      <FormLabel>Item Notes (Optional)</FormLabel>
                      <FormControl>
                        <Textarea placeholder="e.g., Take after food" {...controllerField} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {fields.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => remove(index)}
                    className="mt-2 text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="mr-1 h-4 w-4" /> Remove Item
                  </Button>
                )}
              </Card>
            ))}
            <Button
              type="button"
              variant="outline"
              onClick={() => append({ medicineId: '', dosage: '', duration: '', quantity: 1, notes: '' })}
            >
              <PlusCircle className="mr-2 h-4 w-4" /> Add Medicine Item
            </Button>
            <FormField
              control={form.control}
              name="generalNotes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>General Prescription Notes (Optional)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="e.g., Follow up in 2 weeks." {...field} rows={3} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
          <CardFooter>
            <Button type="submit" disabled={isLoading} className="w-full text-lg py-3 bg-primary hover:bg-primary/90 text-primary-foreground">
              {isLoading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <FileText className="mr-2 h-5 w-5" />}
              {isLoading ? 'Saving Prescription...' : 'Create Prescription'}
            </Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
}
