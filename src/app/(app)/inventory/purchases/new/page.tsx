import { PHARMACY_ROLES } from '@/features/inventory/inventory.constants';
import { nearExpiryCutoff, suggestedOrder } from '@/features/inventory/inventory.lib';
import { listActiveSuppliers, listStock } from '@/features/inventory/inventory.service';
import { InventoryPurchaseForm } from '@/features/inventory/inventory-purchase-form';
import { pageTitle } from '@/i18n/metadata';
import { requireRole } from '@/lib/auth';
import { todayInJakarta } from '@/lib/dates';
import { createClient } from '@/lib/supabase/server';

export const generateMetadata = pageTitle('inventory.titles.newPurchase');

export default async function NewPurchasePage(props: PageProps<'/inventory/purchases/new'>) {
  await requireRole(...PHARMACY_ROLES);

  const today = todayInJakarta();
  const { low } = await props.searchParams;
  const supabase = await createClient();

  // shortcut: prefills the first page of low stock (25 medicines), fetch every page if clinics run lower than that.
  const [suppliers, lowStock] = await Promise.all([
    listActiveSuppliers(supabase),
    low ? listStock(supabase, { filter: 'low', query: '', page: 1, cutoff: nearExpiryCutoff(today) }) : null,
  ]);

  return (
    <InventoryPurchaseForm
      today={today}
      suppliers={suppliers}
      suggested={lowStock?.stock.map((item) => ({
        medicine: { id: item.medicineId, name: item.name, unit: item.unit },
        qty: String(suggestedOrder(item.qtyOnHand, item.minStock)),
      }))}
    />
  );
}
