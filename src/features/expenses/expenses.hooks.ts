import { useTranslations } from 'next-intl';
import { expenseStyle } from './expenses.constants';

export function useExpenseCategoryLabel() {
  const t = useTranslations('expenses.category');

  return (category: string) => {
    const { key } = expenseStyle(category);

    return key ? t(key) : category;
  };
}
