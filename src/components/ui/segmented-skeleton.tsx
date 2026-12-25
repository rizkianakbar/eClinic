import type { ReactNode } from 'react';
import { segmentedGroup, segmentedItem } from './segmented';

type SegmentedSkeletonProps = {
  options: ReactNode[];
  selected?: number | null;
};

export function SegmentedSkeleton(props: SegmentedSkeletonProps) {
  return (
    <div aria-hidden className={segmentedGroup}>
      {props.options.map((option, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a fixed list of options; the position is their identity.
        <span key={index} className={segmentedItem(index === (props.selected === undefined ? 0 : props.selected))}>
          {option}
        </span>
      ))}
    </div>
  );
}
