
import { MedicineGrid } from '@/components/medicine/medicine-grid';
import { MedicineSearchBar } from '@/components/medicine/medicine-search-bar';
import { getMedicines } from '@/lib/data';

// Opt out of caching for this page since search results are dynamic
export const dynamic = 'force-dynamic';
// Or use revalidate = 0 for similar effect for dynamic search
// export const revalidate = 0;

interface HomePageProps {
  searchParams?: {
    search?: string;
  };
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const searchTerm = searchParams?.search || "";
  const medicines = await getMedicines(searchTerm);

  return (
    <div className="space-y-8">
      <section className="text-center py-8 bg-gradient-to-r from-primary/10 via-background to-accent/10 rounded-lg shadow">
        <h1 className="text-4xl font-bold tracking-tight text-primary">Welcome to MediQuick</h1>
        <p className="mt-4 text-lg text-foreground/80">Your trusted partner for fast and reliable medicine delivery.</p>
      </section>

      <MedicineSearchBar />

      {searchTerm && medicines.length > 0 && (
        <p className="text-center text-lg">
          Showing results for: <span className="font-semibold text-primary">{searchTerm}</span>
        </p>
      )}
      {searchTerm && medicines.length === 0 && (
        <p className="text-center text-lg text-muted-foreground">
          No medicines found for: <span className="font-semibold text-destructive">{searchTerm}</span>. Try a different search.
        </p>
      )}

      <MedicineGrid medicines={medicines} />
    </div>
  );
}
