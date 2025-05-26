import { MedicineGrid } from '@/components/medicine/medicine-grid';
import { getMedicines } from '@/lib/data';
import { Search } from 'lucide-react'; // Note: Search functionality is not implemented in this pass
import { Input } from '@/components/ui/input';

export default async function HomePage() {
  const medicines = await getMedicines();

  return (
    <div className="space-y-8">
      <section className="text-center py-8 bg-gradient-to-r from-primary/10 via-background to-accent/10 rounded-lg shadow">
        <h1 className="text-4xl font-bold tracking-tight text-primary">Welcome to MediQuick</h1>
        <p className="mt-4 text-lg text-foreground/80">Your trusted partner for fast and reliable medicine delivery.</p>
      </section>
      
      {/* Placeholder for Search Bar - functionality not implemented */}
      {/* <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input type="search" placeholder="Search for medicines..." className="w-full pl-10 py-2 rounded-lg border" />
      </div> */}
      
      <MedicineGrid medicines={medicines} />
    </div>
  );
}

export const revalidate = 3600; // Revalidate data every hour
