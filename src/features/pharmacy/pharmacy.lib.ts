import { z } from 'zod';
import { keyed } from '@/i18n/keyed';

export const dispenseSchema = z
  .object({
    items: z.array(
      z.object({
        prescription_item_id: z.uuid(),
        not_given: z.boolean(),
        reason: z.string().trim().max(200, 'pharmacy.errors.reasonMax'),
      }),
    ),
  })
  .superRefine((value, context) => {
    value.items.forEach((item, index) => {
      if (item.not_given && item.reason === '') {
        context.addIssue({
          code: 'custom',
          message: 'pharmacy.errors.reasonRequired',
          path: ['items', index, 'reason'],
        });
      }
    });
  })
  .transform((value) => ({
    not_given: value.items
      .filter((item) => item.not_given)
      .map((item) => ({ prescription_item_id: item.prescription_item_id, reason: item.reason })),
  }));

export type DispenseInput = z.input<typeof dispenseSchema>;
export type DispenseValues = z.output<typeof dispenseSchema>;

export const dispensePayloadSchema = z.object({
  not_given: z.array(
    z.object({
      prescription_item_id: z.uuid(),
      reason: z.string().trim().min(1, 'pharmacy.errors.reasonRequired').max(200, 'pharmacy.errors.reasonMax'),
    }),
  ),
});

export const closeStaleSchema = z.object({
  visit_ids: z.array(z.uuid()).min(1).max(200),
  reason: z.string().trim().min(1, 'pharmacy.errors.reasonRequired').max(200, 'pharmacy.errors.reasonMax'),
});

export type CloseStaleValues = z.output<typeof closeStaleSchema>;

type PlannedItem = { id: string; medicineId: string; qty: number };

/** Same order the database dispenses in. */
export function shortItems(items: readonly PlannedItem[], available: ReadonlyMap<string, number>) {
  const left = new Map(available);
  const short = new Set<string>();

  for (const item of items) {
    const stock = left.get(item.medicineId) ?? 0;

    if (stock >= item.qty) left.set(item.medicineId, stock - item.qty);
    else short.add(item.id);
  }

  return short;
}

const PHARMACY_ERRORS = new Set(['insufficient_stock', 'not_given_reason_required', 'not_at_pharmacy', 'not_allowed']);

export function pharmacyErrorMessage(error: { code?: string; message?: string; details?: string }) {
  if (error.code === 'P0001' && error.message && PHARMACY_ERRORS.has(error.message)) {
    return error.details
      ? keyed(`pharmacy.errors.${error.message}`, { item: error.details })
      : `pharmacy.errors.${error.message}`;
  }

  return 'pharmacy.errors.failed';
}

export type DrugLabel = { id: string; title: string; amount: string; signa: string };

type LabelSource = {
  items: { id: string; qty: number; signa: string | null; medicine: { name: string; unit: string } | null }[];
  compounds: { id: string; form: string; quantity: number; signa: string; ingredients: { id: string }[] }[];
};

export function buildDrugLabels(prescription: LabelSource, givenItemIds: ReadonlySet<string>): DrugLabel[] {
  const regular = prescription.items
    .filter((item) => givenItemIds.has(item.id))
    .map((item) => ({
      id: item.id,
      title: item.medicine?.name ?? '',
      amount: `${item.qty} ${item.medicine?.unit ?? ''}`.trim(),
      signa: item.signa ?? '',
    }));

  const compounds = prescription.compounds
    .filter((compound) => compound.ingredients.some((ingredient) => givenItemIds.has(ingredient.id)))
    .map((compound) => ({
      id: compound.id,
      title: `Racikan ${compound.form}`,
      amount: `${compound.quantity} ${compound.form}`,
      signa: compound.signa,
    }));

  return [...regular, ...compounds];
}

type PrescriptionItem = {
  id: string;
  qty: number;
  signa: string | null;
  created_at: string;
  medicine: { id: string; name: string; unit: string; price?: number } | null;
};

export type StockBatch = {
  id: string;
  medicine_id: string;
  batch_no: string;
  expiry_date: string;
  qty_on_hand: number;
  created_at: string;
};

export type BatchPick = { batchNo: string; expiry: string; qty: number };

/** Same walk as `dispense_prescription`: earliest expiry first, ties by batch age. */
export function planFefo(
  items: readonly { id: string; medicineId: string; qty: number }[],
  batches: readonly StockBatch[],
) {
  const left = new Map<string, StockBatch[]>();

  for (const batch of [...batches].sort(
    (a, b) =>
      a.expiry_date.localeCompare(b.expiry_date) ||
      a.created_at.localeCompare(b.created_at) ||
      a.id.localeCompare(b.id),
  )) {
    left.set(batch.medicine_id, [...(left.get(batch.medicine_id) ?? []), { ...batch }]);
  }

  const plan = new Map<string, BatchPick[]>();

  for (const item of items) {
    const queue = left.get(item.medicineId) ?? [];
    const total = queue.reduce((sum, batch) => sum + batch.qty_on_hand, 0);

    if (total < item.qty) {
      plan.set(item.id, []);
      continue;
    }

    const picks: BatchPick[] = [];
    let need = item.qty;

    for (const batch of queue) {
      if (need === 0) break;

      const take = Math.min(need, batch.qty_on_hand);

      if (take === 0) continue;

      batch.qty_on_hand -= take;
      need -= take;
      picks.push({ batchNo: batch.batch_no, expiry: batch.expiry_date, qty: take });
    }

    plan.set(item.id, picks);
  }

  return plan;
}

export type LineCompound = { id: string; form: string; quantity: number; signa: string };

type PrescriptionForLines = {
  items: PrescriptionItem[];
  compounds: { id: string; form: string; quantity: number; signa: string; ingredients: PrescriptionItem[] }[];
};

export function toDispenseLines(
  prescription: PrescriptionForLines,
  available: ReadonlyMap<string, number>,
  batches: readonly StockBatch[] = [],
) {
  const all = [...prescription.items, ...prescription.compounds.flatMap((compound) => compound.ingredients)];
  const dbOrder = [...all].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
  const planned = dbOrder.map((item) => ({ id: item.id, medicineId: item.medicine?.id ?? '', qty: item.qty }));
  const short = shortItems(planned, available);
  const plan = planFefo(planned, batches);

  const line = (item: PrescriptionItem, compound: LineCompound | null) => ({
    id: item.id,
    group: compound?.id ?? null,
    compound,
    name: item.medicine?.name ?? '',
    qty: item.qty,
    unit: item.medicine?.unit ?? '',
    signa: item.signa,
    available: available.get(item.medicine?.id ?? '') ?? 0,
    short: short.has(item.id),
    price: item.medicine?.price ?? 0,
    picks: plan.get(item.id) ?? [],
  });

  return [
    ...prescription.items.map((item) => line(item, null)),
    ...prescription.compounds.flatMap((compound) =>
      compound.ingredients.map((item) =>
        line(item, { id: compound.id, form: compound.form, quantity: compound.quantity, signa: compound.signa }),
      ),
    ),
  ];
}

export function availableFromBatches(batches: readonly StockBatch[]) {
  const available = new Map<string, number>();

  for (const batch of batches)
    available.set(batch.medicine_id, (available.get(batch.medicine_id) ?? 0) + batch.qty_on_hand);

  return available;
}
