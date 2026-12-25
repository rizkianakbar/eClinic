import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { type MessageValues, unkey } from './keyed';

export type { MessageValues } from './keyed';

type Translate = ReturnType<typeof useTranslations<never>>;

function resolve(t: Translate, message: string, values?: MessageValues) {
  const [key, carried] = unkey(message);

  return t.has(key as never) ? t(key as never, { ...carried, ...values } as never) : message;
}

export function useMessage() {
  const t = useTranslations() as unknown as Translate;

  return (message: string, values?: MessageValues) => resolve(t, message, values);
}

export async function getMessage() {
  const t = (await getTranslations()) as unknown as Translate;

  return (message: string, values?: MessageValues) => resolve(t, message, values);
}
