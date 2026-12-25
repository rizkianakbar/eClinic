'use client';

import { createContext, type ReactNode, use, useState } from 'react';

const SETTLE_MS = 1000;

const ArrivalContext = createContext<number | null>(null);

type ArrivalScopeProps = {
  ready?: boolean;
  children: ReactNode;
};

export function ArrivalScope(props: ArrivalScopeProps) {
  const ready = props.ready ?? true;
  const [start, setStart] = useState<number | null>(() => (ready ? Date.now() : null));

  // Data just arrived: the list starts now. Adjusting state during render, per React docs.
  if (ready && start === null) setStart(Date.now());

  return <ArrivalContext value={start}>{props.children}</ArrivalContext>;
}

export function useArriving() {
  const start = use(ArrivalContext);
  const [arriving] = useState(() => start !== null && Date.now() - start > SETTLE_MS);

  return arriving;
}

type ArrivalProps = {
  as?: 'div' | 'li';
  className?: string;
  children: ReactNode;
};

/** The element must not carry its own `transition-*` classes: they would replace the arrival transition. */
export function Arrival(props: ArrivalProps) {
  const arriving = useArriving();
  const Tag = props.as ?? 'div';

  return (
    <Tag data-arriving={arriving || undefined} className={props.className}>
      {props.children}
    </Tag>
  );
}
