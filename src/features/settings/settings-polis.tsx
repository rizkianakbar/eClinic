import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatRupiah } from '@/lib/money';
import { setPoliActiveAction } from './settings.actions';
import type { listConsultationServices, listPolis } from './settings.service';
import { SettingsActiveToggle } from './settings-active-toggle';
import { SettingsPoliDialog } from './settings-poli-dialog';

type SettingsPolisProps = {
  polis: Awaited<ReturnType<typeof listPolis>>;
  consultationServices: Awaited<ReturnType<typeof listConsultationServices>>;
};

export function SettingsPolis(props: SettingsPolisProps) {
  const t = useTranslations('settings.polis');
  const tc = useTranslations('common');

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{t('intro')}</p>
        <SettingsPoliDialog mode="create" consultationServices={props.consultationServices} />
      </div>

      {props.polis.length === 0 ? (
        <p className="rounded-lg border p-4 text-sm text-muted-foreground">{t('empty')}</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('colName')}</TableHead>
              <TableHead className="hidden md:table-cell">{t('colBpjs')}</TableHead>
              <TableHead className="hidden md:table-cell">{t('colConsultation')}</TableHead>
              <TableHead className="hidden md:table-cell">{t('colStatus')}</TableHead>
              <TableHead className="text-right">{t('colActions')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {props.polis.map((poli) => (
              <TableRow key={poli.id} className={poli.is_active ? undefined : 'text-muted-foreground'}>
                <TableCell>
                  <span className="block font-medium">{poli.name}</span>
                  <span className="block text-[0.8125rem] text-muted-foreground md:hidden">
                    {[
                      poli.consultation && formatRupiah(poli.consultation.price),
                      poli.bpjs_poli_code && `BPJS ${poli.bpjs_poli_code}`,
                      !poli.is_active && tc('inactive'),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </TableCell>
                <TableCell className="hidden md:table-cell">{poli.bpjs_poli_code ?? '-'}</TableCell>
                <TableCell className="hidden md:table-cell">
                  {poli.consultation ? `${poli.consultation.name} · ${formatRupiah(poli.consultation.price)}` : '-'}
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <Badge variant={poli.is_active ? 'secondary' : 'outline'}>
                    {poli.is_active ? tc('active') : tc('inactive')}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex flex-wrap items-center justify-end gap-1">
                    <SettingsPoliDialog mode="edit" poli={poli} consultationServices={props.consultationServices} />
                    <SettingsActiveToggle
                      id={poli.id}
                      isActive={poli.is_active}
                      action={setPoliActiveAction}
                      name={poli.name}
                      consequence={t('deactivateConsequence')}
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
