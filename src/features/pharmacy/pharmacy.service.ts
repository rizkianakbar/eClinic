import 'server-only';
import { todayInJakarta } from '@/lib/dates';
import type { ActionResult } from '@/lib/query';
import type { SupabaseClient } from '@/lib/supabase/server';
import {
  availableFromBatches,
  type CloseStaleValues,
  type DispenseValues,
  pharmacyErrorMessage,
  type StockBatch,
} from './pharmacy.lib';

const VISIT_SELECT =
  'id, status, queue_no, payer_type, visit_date, updated_at, patient:patients(full_name, mrn, birth_date, sex), poli:polis(name), doctor:profiles!visits_doctor_id_fkey(full_name)';

export async function listPharmacyQueue(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from('visits')
    .select(VISIT_SELECT)
    .eq('status', 'to_pharmacy')
    .order('updated_at');

  if (error) throw new Error(`listPharmacyQueue failed: ${error.code}`);

  return data;
}

export async function listDispensedToday(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from('dispensations')
    .select(
      'id, dispensed_at, items:dispense_items(status), dispenser:profiles(full_name), visit:visits(id, queue_no, payer_type, patient:patients(full_name, mrn))',
    )
    .gte('dispensed_at', `${todayInJakarta()}T00:00:00+07:00`)
    .order('dispensed_at', { ascending: false })
    .limit(50);

  if (error) throw new Error(`listDispensedToday failed: ${error.code}`);

  return data;
}

export async function getPharmacyVisit(supabase: SupabaseClient, visitId: string) {
  const { data, error } = await supabase.from('visits').select(VISIT_SELECT).eq('id', visitId).maybeSingle();

  if (error) throw new Error(`getPharmacyVisit failed: ${error.code}`);

  return data;
}

export async function listUsableBatches(supabase: SupabaseClient, medicineIds: string[]): Promise<StockBatch[]> {
  if (medicineIds.length === 0) return [];

  const { data, error } = await supabase
    .from('stock_batches')
    .select('id, medicine_id, batch_no, expiry_date, qty_on_hand, created_at')
    .in('medicine_id', [...new Set(medicineIds)])
    .gt('qty_on_hand', 0)
    .gt('expiry_date', todayInJakarta())
    .order('expiry_date');

  if (error) throw new Error(`listUsableBatches failed: ${error.code}`);

  return data;
}

export async function availableStock(supabase: SupabaseClient, medicineIds: string[]) {
  return availableFromBatches(await listUsableBatches(supabase, medicineIds));
}

export async function getDispensation(supabase: SupabaseClient, visitId: string) {
  const { data, error } = await supabase
    .from('dispensations')
    .select(
      'id, dispensed_at, dispenser:profiles(full_name), items:dispense_items(id, prescription_item_id, qty, status, not_given_reason, unit_price, batch:stock_batches(batch_no, expiry_date))',
    )
    .eq('visit_id', visitId)
    .maybeSingle();

  if (error) throw new Error(`getDispensation failed: ${error.code}`);

  return data;
}

export async function getClinicName(supabase: SupabaseClient) {
  const { data } = await supabase.from('clinics').select('name, address, phone').maybeSingle();

  return data;
}

export async function dispense(
  supabase: SupabaseClient,
  visitId: string,
  values: DispenseValues,
): Promise<ActionResult> {
  const { error } = await supabase.rpc('dispense_prescription', {
    p_visit_id: visitId,
    p_not_given: values.not_given,
  });

  return error ? { ok: false, error: pharmacyErrorMessage(error) } : { ok: true, data: undefined };
}

/** Hands nothing over: every medicine is marked not given, and the visit goes on to the cashier. Earlier days only. */
export async function closeStalePrescriptions(
  supabase: SupabaseClient,
  values: CloseStaleValues,
): Promise<ActionResult> {
  const { data, error } = await supabase
    .from('visits')
    .select('id, prescriptions(items:prescription_items(id))')
    .in('id', values.visit_ids)
    .eq('status', 'to_pharmacy')
    .lt('visit_date', todayInJakarta());

  if (error) return { ok: false, error: 'pharmacy.errors.failed' };

  for (const visit of data) {
    const items = [visit.prescriptions].flat().flatMap((prescription) => prescription?.items ?? []);

    const result = await dispense(supabase, visit.id, {
      not_given: items.map((item) => ({ prescription_item_id: item.id, reason: values.reason })),
    });

    if (!result.ok) return result;
  }

  return { ok: true, data: undefined };
}
