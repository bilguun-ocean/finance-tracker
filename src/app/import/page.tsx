import { CsvImporter } from "@/components/csv-importer";
import { db, schema } from "@/db";

export const dynamic = "force-dynamic";

export default async function ImportPage() {
  const categories = db.select().from(schema.categories).all();
  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-6">Import Transactions</h1>
      <CsvImporter categories={categories} />
    </div>
  );
}
