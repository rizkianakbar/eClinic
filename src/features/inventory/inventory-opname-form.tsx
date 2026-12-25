'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useMessage } from '@/i18n/message';
import { formatDate } from '@/lib/dates';
import { useActionMutation } from '@/lib/query';
import { cn } from '@/lib/utils';
import { postStockOpnameAction } from './inventory.actions';
import { type OpnameFormInput, type OpnameValues, opnameFormSchema } from './inventory.lib';
import type { listOpnameBatches } from './inventory.service';

type InventoryOpnameFormProps = {
  batches: Awaited<ReturnType<typeof listOpnameBatches>>;
  today: string;
};

export function InventoryOpnameForm(props: InventoryOpnameFormProps) {
  const t = useTranslations('inventory');
  const tc = useTranslations('common');
  const locale = useLocale();
  const message = useMessage();
  const router = useRouter();
  const [filter, setFilter] = useState('');
  const post = useActionMutation(postStockOpnameAction);

  const form = useForm<OpnameFormInput, unknown, OpnameValues>({
    resolver: zodResolver(opnameFormSchema),
    defaultValues: {
      note: '',
      rows: props.batches.map((batch) => ({
        batch_id: batch.id,
        system_qty: batch.qty_on_hand,
        counted: '',
        reason: '',
      })),
    },
  });

  const rows = useWatch({ control: form.control, name: 'rows' });
  const { errors } = form.formState;
  const needle = filter.trim().toLowerCase();

  if (props.batches.length === 0) {
    return <p className="rounded-lg border p-4 text-sm text-muted-foreground">{t('opnameForm.noBatches')}</p>;
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={form.handleSubmit((values) =>
        post.mutate(values, {
          onSuccess: (opname) => {
            toast.success(t('opnameForm.saved'));
            router.push(`/inventory/opname/${opname.id}`);
          },
        }),
      )}>
      <Input
        type="search"
        aria-label={t('opnameForm.filter')}
        placeholder={t('opnameForm.filterPlaceholder')}
        className="max-w-sm"
        value={filter}
        onChange={(event) => setFilter(event.target.value)}
      />
      <Table className="max-sm:block">
        <TableHeader className="max-sm:hidden">
          <TableRow>
            <TableHead>{t('opname.colMedicine')}</TableHead>
            <TableHead>{t('opname.colBatch')}</TableHead>
            <TableHead>{t('purchase.colExpiry')}</TableHead>
            <TableHead className="text-right">{t('opname.colSystem')}</TableHead>
            <TableHead className="w-24">{t('opname.colCounted')}</TableHead>
            <TableHead>{t('opname.colDifference')}</TableHead>
            <TableHead className="min-w-48">{t('opname.colReason')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="max-sm:block">
          {props.batches.map((batch, index) => {
            const counted = rows[index]?.counted ?? '';
            const difference = /^\d+$/.test(counted) ? Number(counted) - batch.qty_on_hand : null;
            const hidden = needle !== '' && !(batch.medicine?.name ?? '').toLowerCase().includes(needle);

            return (
              <TableRow
                key={batch.id}
                className={cn('max-sm:flex max-sm:flex-wrap max-sm:items-center', hidden && 'hidden max-sm:hidden')}>
                <TableCell className="font-medium max-sm:w-full max-sm:pb-0">
                  {batch.medicine?.name}
                  <span
                    className={cn(
                      'tabular block text-[0.8125rem] font-normal sm:hidden',
                      batch.expiry_date <= props.today ? 'text-destructive' : 'text-muted-foreground',
                    )}>
                    {batch.batch_no} · {formatDate(batch.expiry_date, locale)}
                  </span>
                </TableCell>
                <TableCell className="tabular hidden sm:table-cell">{batch.batch_no}</TableCell>
                <TableCell
                  className={cn(
                    'hidden sm:table-cell',
                    batch.expiry_date <= props.today && 'font-medium text-destructive',
                  )}>
                  {formatDate(batch.expiry_date, locale)}
                </TableCell>
                <TableCell className="max-sm:flex-1 max-sm:pl-4 sm:text-right">
                  <span className="text-muted-foreground sm:hidden">{t('opname.colSystem')} </span>
                  {batch.qty_on_hand} {batch.medicine?.unit}
                </TableCell>
                <TableCell>
                  <Input
                    className="max-sm:w-24"
                    placeholder={t('opname.colCounted')}
                    aria-label={t('opnameForm.countedLabel', {
                      medicine: batch.medicine?.name ?? '',
                      batch: batch.batch_no,
                    })}
                    inputMode="numeric"
                    aria-invalid={Boolean(errors.rows?.[index]?.counted)}
                    {...form.register(`rows.${index}.counted`)}
                  />
                </TableCell>
                <TableCell
                  className={cn(
                    'max-sm:w-14',
                    difference !== null && difference !== 0 && 'font-medium text-destructive',
                  )}>
                  {difference === null ? '' : difference > 0 ? `+${difference}` : difference}
                </TableCell>
                <TableCell className="max-sm:w-full max-sm:pt-0 max-sm:pl-4 max-sm:empty:hidden">
                  {difference !== null && difference !== 0 && (
                    <Input
                      aria-label={t('opnameForm.reasonLabel')}
                      placeholder={t('opnameForm.reasonPlaceholder')}
                      aria-invalid={Boolean(errors.rows?.[index]?.reason)}
                      {...form.register(`rows.${index}.reason`)}
                    />
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {(errors.rows?.root?.message ?? errors.rows?.message) && (
        <p className="text-sm text-destructive">{message(errors.rows?.root?.message ?? errors.rows?.message ?? '')}</p>
      )}
      {Array.isArray(errors.rows) && errors.rows.some(Boolean) && (
        <p className="text-sm text-destructive">{t('opnameForm.checkRows')}</p>
      )}
      <FormField
        label={t('purchaseForm.note')}
        htmlFor="opname_note"
        error={errors.note?.message}
        hint={tc('optional')}
        className="max-w-xl">
        <Input id="opname_note" {...form.register('note')} />
      </FormField>
      <div>
        <Button type="submit" disabled={post.isPending}>
          {post.isPending ? tc('saving') : t('opnameForm.save')}
        </Button>
      </div>
    </form>
  );
}
