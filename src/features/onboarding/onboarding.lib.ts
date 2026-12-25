export type CompanyFacts = {
  pricedPolis: number;
  medicines: number;
};

export type BranchFacts = {
  hasAddress: boolean;
  hasPhone: boolean;
  doctors: number;
  schedules: number;
  team: number;
};

export type SetupStepKey = 'polis' | 'medicines' | 'profile' | 'doctors' | 'schedules' | 'team';

export type SetupStep = { key: SetupStepKey; href: string; done: boolean };

export function companySetupSteps(facts: CompanyFacts) {
  return [
    { key: 'polis', href: '/settings/polis', done: facts.pricedPolis > 0 },
    { key: 'medicines', href: '/settings/medicines', done: facts.medicines > 0 },
  ] as const satisfies readonly SetupStep[];
}

export function branchSetupSteps(facts: BranchFacts) {
  return [
    { key: 'profile', href: '/settings/clinic', done: facts.hasAddress && facts.hasPhone },
    { key: 'doctors', href: '/settings/staff?new=doctor', done: facts.doctors > 0 },
    { key: 'schedules', href: '/settings/schedules', done: facts.schedules > 0 },
    { key: 'team', href: '/settings/staff?new=1', done: facts.team > 0 },
  ] as const satisfies readonly SetupStep[];
}

export function allDone(steps: readonly SetupStep[]) {
  return steps.every((step) => step.done);
}
