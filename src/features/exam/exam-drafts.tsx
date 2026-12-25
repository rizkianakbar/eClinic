'use client';

import { createContext, type ReactNode, use, useCallback, useMemo, useRef, useState } from 'react';

export type ExamDraft = {
  label: string;
  commit: () => Promise<boolean>;
};

type ExamDrafts = {
  pending: string[];
  register: (key: string, draft: ExamDraft | null) => void;
  commitAll: () => Promise<boolean>;
};

const NONE: ExamDrafts = { pending: [], register: () => {}, commitAll: async () => true };

const ExamDraftsContext = createContext<ExamDrafts>(NONE);

type ExamDraftsProviderProps = {
  children: ReactNode;
};

export function ExamDraftsProvider(props: ExamDraftsProviderProps) {
  const drafts = useRef(new Map<string, ExamDraft>());
  const [pending, setPending] = useState<string[]>([]);

  const register = useCallback((key: string, draft: ExamDraft | null) => {
    if (draft) drafts.current.set(key, draft);
    else drafts.current.delete(key);

    setPending([...drafts.current.values()].map((item) => item.label));
  }, []);

  const commitAll = useCallback(async () => {
    for (const draft of [...drafts.current.values()]) {
      if (!(await draft.commit())) return false;
    }

    return true;
  }, []);

  const value = useMemo(() => ({ pending, register, commitAll }), [pending, register, commitAll]);

  return <ExamDraftsContext value={value}>{props.children}</ExamDraftsContext>;
}

export function useExamDrafts() {
  return use(ExamDraftsContext);
}
