
import { fetchAllDoctorsAction } from "@/lib/actions";
import { DoctorList } from "@/components/doctors/doctor-list";
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Find a Doctor - MediQuick',
  description: 'Browse and schedule consultations with our qualified doctors.',
};

export default async function DoctorsPage() {
  const { doctors, error } = await fetchAllDoctorsAction();

  if (error) {
    return <p className="text-center text-destructive">Error fetching doctors: {error}</p>;
  }
  if (!doctors || doctors.length === 0) {
    return <p className="text-center text-muted-foreground">No doctors available at the moment.</p>;
  }

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-8 text-center text-primary">Our Doctors</h1>
      <DoctorList doctors={doctors} />
    </div>
  );
}

export const revalidate = 60; // Revalidate doctors list every 60 seconds
