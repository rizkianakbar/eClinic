import { useMutation } from '@tanstack/react-query';
import { unwrap } from '@/lib/query';
import { switchBranchAction } from './branches.actions';

/** A full page load, not a router refresh: the live queue subscription and client caches belong to the old branch. */
export function useSwitchBranch(next = '/dashboard') {
  return useMutation({
    mutationFn: async (clinicId: string) => unwrap(await switchBranchAction(clinicId)),
    onSuccess: () => window.location.assign(next),
  });
}
