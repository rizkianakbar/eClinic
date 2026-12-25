import { useMutation, useQuery } from '@tanstack/react-query';
import { type ActionResult, unwrap, useDebouncedValue } from '@/lib/query';
import { queryKeys } from '@/lib/query-keys';
import { checkSlugAction, signUpAction, siteSignInAction } from './tenants.actions';
import type { SignupValues, SiteLoginValues } from './tenants.lib';

export function useSlugAvailability(slug: string) {
  const debounced = useDebouncedValue(slug.trim().toLowerCase(), 350);

  const query = useQuery({
    queryKey: queryKeys.tenants.slug(debounced),
    queryFn: async () => unwrap(await checkSlugAction(debounced)),
    enabled: debounced.length > 0,
    staleTime: 10_000,
  });

  // While typing, the last answer belongs to another value: report "checking", not a stale verdict.
  return { ...query, settled: debounced === slug.trim().toLowerCase() };
}

function useHandoffMutation<TValues>(action: (values: TValues) => Promise<ActionResult<{ url: string }>>) {
  return useMutation({
    mutationFn: async (values: TValues) => unwrap(await action(values)),
    onSuccess: ({ url }) => window.location.assign(url),
  });
}

export function useSignUp(trap: () => { website: string; startedAt: number }) {
  return useHandoffMutation<SignupValues>((values) => signUpAction(values, trap()));
}

export function useSiteSignIn() {
  return useHandoffMutation<SiteLoginValues>(siteSignInAction);
}
