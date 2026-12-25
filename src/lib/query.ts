import { MutationCache, QueryClient, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import type { MessageValues } from '@/i18n/keyed';
import { queryKeys } from './query-keys';

export type ErrorText = (message: string, values?: MessageValues) => string;

export function makeQueryClient(text: { current: ErrorText }) {
  return new QueryClient({
    defaultOptions: {
      // supabase-js already retries reads; retrying on top of that hid an error for over 30 seconds.
      queries: { staleTime: 30_000, retry: false },
    },
    mutationCache: new MutationCache({
      onError(error) {
        // A Server Action that redirects (e.g. an expired session) is navigation, not a failure.
        if (isNavigationSignal(error)) return;

        // Anything else (network down, a crashed action) carries a technical English message, not one for staff.
        if (error instanceof ActionError) toast.error(text.current(error.message || 'errors.generic', error.values));
        else toast.error(text.current('errors.generic'));
      },
    }),
  });
}

/** Next.js signals redirect()/notFound() by throwing errors with these digests. */
export function isNavigationSignal(error: unknown) {
  const digest = (error as { digest?: unknown } | null)?.digest;

  return (
    typeof digest === 'string' && (digest.startsWith('NEXT_REDIRECT') || digest.startsWith('NEXT_HTTP_ERROR_FALLBACK'))
  );
}

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string; values?: MessageValues };

export class ActionError extends Error {
  constructor(
    message: string,
    readonly values?: MessageValues,
  ) {
    super(message);
  }
}

export function unwrap<T>(result: ActionResult<T>) {
  if (!result.ok) throw new ActionError(result.error, result.values);

  return result.data;
}

export function useActionMutation<TVariables, TData = void>(
  action: (variables: TVariables) => Promise<ActionResult<TData>>,
) {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (variables: TVariables) => unwrap(await action(variables)),
    onSuccess: () => {
      router.refresh();
      void queryClient.invalidateQueries({ queryKey: queryKeys.queue.all });
    },
  });
}

export function useDebouncedValue<T>(value: T, delayMs: number) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);

    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
