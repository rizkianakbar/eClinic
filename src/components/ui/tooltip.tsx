'use client';

import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

function TooltipProvider(props: { children: ReactNode }) {
  return (
    <TooltipPrimitive.Provider delay={0} closeDelay={0}>
      {props.children}
    </TooltipPrimitive.Provider>
  );
}

type TooltipProps = {
  trigger: TooltipPrimitive.Trigger.Props['render'];
  content: ReactNode;
  side?: TooltipPrimitive.Positioner.Props['side'];
  className?: string;
};

function Tooltip(props: TooltipProps) {
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger render={props.trigger} />
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Positioner side={props.side ?? 'bottom'} sideOffset={6} className="z-50">
          <TooltipPrimitive.Popup
            className={cn(
              'max-w-72 origin-(--transform-origin) rounded-lg bg-foreground px-2.5 py-1.5 text-xs text-background shadow-[0_8px_24px_-8px_rgb(15_31_27/0.4)] transition-[transform,opacity] duration-125 ease-out data-ending-style:scale-[0.97] data-ending-style:opacity-0 data-instant:duration-0 data-starting-style:scale-[0.97] data-starting-style:opacity-0',
              props.className,
            )}>
            {props.content}
          </TooltipPrimitive.Popup>
        </TooltipPrimitive.Positioner>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}

export { Tooltip, TooltipProvider };
