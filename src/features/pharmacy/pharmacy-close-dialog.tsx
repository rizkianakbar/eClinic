'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { useActionMutation } from '@/lib/query';
import { closeStalePrescriptionsAction } from './pharmacy.actions';
import { closeStaleSchema } from './pharmacy.lib';

type PharmacyCloseDialogProps = {
  visitIds: string[];
  label: string;
  accessibleLabel?: string;
};

export function PharmacyCloseDialog(props: PharmacyCloseDialogProps) {
  const t = useTranslations('pharmacy.stale');
  const tc = useTranslations('common');
  const [open, setOpen] = useState(false);
  const close = useActionMutation(closeStalePrescriptionsAction);
  const count = props.visitIds.length;

  const form = useForm({
    resolver: zodResolver(closeStaleSchema.pick({ reason: true })),
    defaultValues: { reason: t('defaultReason') },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button variant="outline" size="sm" aria-label={props.accessibleLabel} onClick={() => setOpen(true)}>
        {props.label}
      </Button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('title', { count })}</DialogTitle>
          <DialogDescription>{t('description')}</DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="flex flex-col gap-5"
          onSubmit={form.handleSubmit((values) =>
            close.mutate(
              { visit_ids: props.visitIds, reason: values.reason },
              {
                onSuccess: () => {
                  setOpen(false);
                  toast.success(t('done', { count }));
                },
              },
            ),
          )}>
          <FormField label={t('reason')} htmlFor="close_reason" error={form.formState.errors.reason?.message}>
            <Input
              id="close_reason"
              aria-invalid={Boolean(form.formState.errors.reason)}
              {...form.register('reason')}
            />
          </FormField>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>{tc('cancel')}</DialogClose>
            <Button type="submit" disabled={close.isPending}>
              {close.isPending ? tc('saving') : t('confirm')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
