'use client';

import { EllipsisIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { type ActionResult, useActionMutation } from '@/lib/query';

type SettingsActiveToggleProps = {
  id: string;
  isActive: boolean;
  action: (id: string, isActive: boolean) => Promise<ActionResult>;
  name: string;
  consequence: string;
  confirm?: boolean;
};

export function SettingsActiveToggle(props: SettingsActiveToggleProps) {
  const t = useTranslations('settings.toggle');
  const tc = useTranslations('common');
  const [confirming, setConfirming] = useState(false);
  const toggle = useActionMutation((isActive: boolean) => props.action(props.id, isActive));

  function run(isActive: boolean) {
    toggle.mutate(isActive, {
      onSuccess: () => {
        setConfirming(false);

        if (isActive || props.confirm)
          return toast.success(t(isActive ? 'activated' : 'deactivated', { name: props.name }));

        toast.success(t('deactivated', { name: props.name }), {
          description: props.consequence,
          duration: 8000,
          action: { label: t('undo'), onClick: () => run(true) },
        });
      },
    });
  }

  if (!props.confirm) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={t('more', { name: props.name })}
          disabled={toggle.isPending}
          className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50 data-popup-open:bg-muted">
          <EllipsisIcon className="size-4" aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem tone={props.isActive ? 'destructive' : undefined} onClick={() => run(!props.isActive)}>
            {t(props.isActive ? 'deactivate' : 'activate')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  if (!props.isActive) {
    return (
      <Button variant="outline" size="sm" disabled={toggle.isPending} onClick={() => run(true)}>
        {t('activate')}
      </Button>
    );
  }

  return (
    <Dialog open={confirming} onOpenChange={setConfirming}>
      <Button
        variant="ghost"
        size="sm"
        className="text-destructive hover:bg-status-cancelled-soft hover:text-destructive"
        onClick={() => setConfirming(true)}>
        {t('deactivate')}
      </Button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('title', { name: props.name })}</DialogTitle>
          <DialogDescription>{t('description', { consequence: props.consequence })}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{tc('cancel')}</DialogClose>
          <Button variant="destructive" disabled={toggle.isPending} onClick={() => run(false)}>
            {toggle.isPending ? t('processing') : t('deactivate')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
