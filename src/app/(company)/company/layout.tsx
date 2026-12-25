import { CompanyShell } from '@/features/company/company-shell';
import { requireCompanyOwner } from '@/lib/auth';

export default async function CompanyLayout(props: LayoutProps<'/company'>) {
  const { account } = await requireCompanyOwner();

  return <CompanyShell account={account}>{props.children}</CompanyShell>;
}
