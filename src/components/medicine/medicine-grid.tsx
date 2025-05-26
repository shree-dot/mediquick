import type { Medicine } from '@/types';
import { MedicineCard } from './medicine-card';

interface MedicineGridProps {
  medicines: Medicine[];
}

export function MedicineGrid({ medicines }: MedicineGridProps) {
  if (!medicines || medicines.length === 0) {
    return <p className="text-center text-muted-foreground">No medicines available at the moment. Please check back later.</p>;
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-6">
      {medicines.map((medicine) => (
        <MedicineCard key={medicine.id} medicine={medicine} />
      ))}
    </div>
  );
}
