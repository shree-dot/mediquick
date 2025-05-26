
"use client";

import type { Doctor } from "@/types";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Stethoscope, UserCircle } from "lucide-react";
import Link from "next/link"; // For potential future link to doctor profile
import { ScheduleConsultationForm } from "@/components/consultations/schedule-consultation-form";
import { useAuth } from "@/contexts/auth-context";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface DoctorListProps {
  doctors: Doctor[];
}

export function DoctorList({ doctors }: DoctorListProps) {
  const { currentUser } = useAuth();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {doctors.map((doctor) => (
        <Card key={doctor.id} className="flex flex-col shadow-lg hover:shadow-xl transition-shadow">
          <CardHeader>
            <div className="flex items-center space-x-3 mb-2">
                <Avatar className="h-12 w-12">
                    <AvatarImage src={`https://placehold.co/100x100.png?text=${doctor.name.charAt(0)}`} alt={doctor.name} data-ai-hint="doctor profile" />
                    <AvatarFallback className="bg-muted text-muted-foreground text-xl">
                        {doctor.name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                </Avatar>
                <div>
                    <CardTitle className="text-xl">{doctor.name}</CardTitle>
                    <CardDescription className="flex items-center text-sm">
                        <Stethoscope className="mr-1.5 h-4 w-4 text-primary" /> {doctor.specialty}
                    </CardDescription>
                </div>
            </div>
          </CardHeader>
          <CardContent className="flex-grow">
            <p className="text-sm text-muted-foreground mb-4">
              {/* Placeholder for doctor bio or more info */}
              Dr. {doctor.name.split(' ').pop()} is a dedicated {doctor.specialty.toLowerCase()} with several years of experience.
            </p>
          </CardContent>
          <CardFooter>
            {currentUser ? (
              <ScheduleConsultationForm doctorId={doctor.id} doctorName={doctor.name} />
            ) : (
              <Button asChild className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">
                <Link href="/login">Login to Schedule</Link>
              </Button>
            )}
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}
