import { z } from 'zod';
import { addMonths } from '@/lib/dates';
import { rupiahField } from '@/lib/money';

const optionalText = (max: number, message: string) =>
  z
    .string()
    .nullish()
    .transform((value) => (value ?? '').trim())
    .refine((value) => value.length <= max, message)
    .transform((value) => value || null);

export const MEDICINE_UNITS = [
  'tablet',
  'kaplet',
  'kapsul',
  'botol',
  'sachet',
  'tube',
  'ampul',
  'vial',
  'strip',
  'ml',
  'pcs',
] as const;

export const medicineSchema = z.object({
  name: z.string().trim().min(1, 'inventory.errors.nameRequired').max(200, 'inventory.errors.nameTooLong'),
  unit: z.string().trim().toLowerCase().min(1, 'inventory.errors.unitRequired').max(30, 'inventory.errors.unitTooLong'),
  price: rupiahField(),
  kfa_code: z
    .string()
    .nullish()
    .transform((value) => (value ?? '').trim())
    .refine((value) => value === '' || /^[0-9A-Za-z]{1,20}$/.test(value), 'inventory.errors.kfa')
    .transform((value) => value || null),
  min_stock: z.coerce
    .number<string | number>({ error: 'inventory.errors.minStockNumber' })
    .int('inventory.errors.minStockInteger')
    .min(0, 'inventory.errors.minStockNegative'),
});

export type MedicineInput = z.input<typeof medicineSchema>;
export type MedicineValues = z.output<typeof medicineSchema>;

export const supplierSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'inventory.errors.supplierNameRequired')
    .max(200, 'inventory.errors.supplierNameTooLong'),
  phone: optionalText(30, 'inventory.errors.phoneTooLong'),
  address: optionalText(500, 'inventory.errors.addressTooLong'),
});

export type SupplierInput = z.input<typeof supplierSchema>;
export type SupplierValues = z.output<typeof supplierSchema>;

export const MEDICINES_PAGE_SIZE = 25;

export function parsePage(value: string | string[] | undefined) {
  const page = Number(Array.isArray(value) ? value[0] : value);

  return Number.isInteger(page) && page > 1 ? page : 1;
}

export const NEAR_EXPIRY_MONTHS = 3;

export function nearExpiryCutoff(today: string) {
  return addMonths(today, NEAR_EXPIRY_MONTHS);
}

export type StockLevel = 'empty' | 'low' | 'ok';

export function stockLevel(stock: { qty_on_hand: number; min_stock: number }): StockLevel {
  if (stock.qty_on_hand <= 0) return 'empty';

  return stock.qty_on_hand <= stock.min_stock ? 'low' : 'ok';
}

/** Enough to bring the medicine back to twice its minimum. */
export const suggestedOrder = (qtyOnHand: number, minStock: number) => Math.max(1, minStock * 2 - qtyOnHand);

export const STOCK_FILTERS = ['all', 'low', 'expiring'] as const;

export type StockFilter = (typeof STOCK_FILTERS)[number];

export function parseStockFilter(value: string | string[] | undefined): StockFilter {
  const filter = Array.isArray(value) ? value[0] : value;

  return STOCK_FILTERS.includes(filter as StockFilter) ? (filter as StockFilter) : 'all';
}

const pickedMedicine = z
  .object({ id: z.uuid(), name: z.string(), unit: z.string() })
  .nullable()
  .refine((medicine) => medicine !== null, 'inventory.errors.pickMedicine');

export function purchaseFormSchema(today: string) {
  return z.object({
    supplier_id: z.uuid('inventory.errors.pickSupplier'),
    invoice_no: optionalText(50, 'inventory.errors.invoiceNoTooLong'),
    purchase_date: z
      .string()
      .min(1, 'inventory.errors.purchaseDateRequired')
      .pipe(z.iso.date('inventory.errors.purchaseDateInvalid'))
      .refine((value) => value <= today, 'inventory.errors.purchaseDateFuture'),
    note: optionalText(500, 'inventory.errors.noteTooLong'),
    items: z
      .array(
        z.object({
          medicine: pickedMedicine,
          batch_no: z.string().trim().min(1, 'inventory.errors.batchRequired').max(50, 'inventory.errors.batchTooLong'),
          expiry_date: z
            .string()
            .min(1, 'inventory.errors.expiryRequired')
            .pipe(z.iso.date('inventory.errors.expiryInvalid'))
            .refine((value) => value > today, 'inventory.errors.expired'),
          qty: z.coerce
            .number<string | number>({ error: 'inventory.errors.qtyNumber' })
            .int('inventory.errors.qtyInteger')
            .min(1, 'inventory.errors.qtyMin')
            .max(100000, 'inventory.errors.qtyTooLarge'),
          unit_cost: rupiahField(),
        }),
      )
      .min(1, 'inventory.errors.itemsEmpty')
      .max(100, 'inventory.errors.itemsTooMany'),
  });
}

export type PurchaseFormInput = z.input<ReturnType<typeof purchaseFormSchema>>;
export type PurchaseFormValues = z.output<ReturnType<typeof purchaseFormSchema>>;

export function toPurchasePayload(values: PurchaseFormValues) {
  return {
    supplier_id: values.supplier_id,
    invoice_no: values.invoice_no,
    purchase_date: values.purchase_date,
    note: values.note,
    items: values.items.map(({ medicine, ...item }) => ({ ...item, medicine_id: medicine!.id })),
  };
}

export type PurchasePayload = ReturnType<typeof toPurchasePayload>;

export function purchaseTotal(items: readonly { qty: number; unit_cost: number }[]) {
  return items.reduce((total, item) => total + item.qty * item.unit_cost, 0);
}

export const opnameFormSchema = z
  .object({
    note: optionalText(500, 'inventory.errors.noteTooLong'),
    rows: z.array(
      z.object({
        batch_id: z.uuid(),
        system_qty: z.number().int(),
        counted: z.string().trim(),
        reason: z.string().trim().max(200, 'inventory.errors.reasonTooLong'),
      }),
    ),
  })
  .superRefine((value, context) => {
    let counted = 0;

    value.rows.forEach((row, index) => {
      if (row.counted === '') return;

      counted += 1;

      if (!/^\d+$/.test(row.counted)) {
        context.addIssue({
          code: 'custom',
          message: 'inventory.errors.countedInteger',
          path: ['rows', index, 'counted'],
        });
      } else if (Number(row.counted) !== row.system_qty && row.reason === '') {
        context.addIssue({
          code: 'custom',
          message: 'inventory.errors.differenceReason',
          path: ['rows', index, 'reason'],
        });
      }
    });

    if (counted === 0) context.addIssue({ code: 'custom', message: 'inventory.errors.countOne', path: ['rows'] });
  })
  .transform((value) => ({
    note: value.note,
    items: value.rows
      .filter((row) => row.counted !== '')
      .map((row) => ({ batch_id: row.batch_id, counted_qty: Number(row.counted), reason: row.reason || null })),
  }));

export type OpnameFormInput = z.input<typeof opnameFormSchema>;
export type OpnameValues = z.output<typeof opnameFormSchema>;

export const opnamePayloadSchema = z.object({
  note: z.string().max(500).nullable(),
  items: z
    .array(
      z.object({ batch_id: z.uuid(), counted_qty: z.number().int().min(0), reason: z.string().max(200).nullable() }),
    )
    .min(1, 'inventory.errors.countOne')
    .max(2000),
});

const STOCK_ERRORS: Record<string, string> = {
  not_allowed: 'inventory.errors.notAllowed',
  supplier_inactive: 'inventory.errors.supplierInactive',
  purchase_date_invalid: 'inventory.errors.purchaseDateFuture',
  items_invalid: 'inventory.errors.itemsInvalid',
  medicine_inactive: 'inventory.errors.medicineInactive',
  expiry_past: 'inventory.errors.expiryPast',
  // The form asks for a reason on every difference it can see: a missing one means stock moved meanwhile.
  opname_reason_required: 'inventory.errors.stockChanged',
};

export function stockErrorMessage(error: { code?: string; message?: string }) {
  if (error.code === 'P0001' && error.message && STOCK_ERRORS[error.message]) return STOCK_ERRORS[error.message];

  return 'inventory.errors.saveFailed';
}
