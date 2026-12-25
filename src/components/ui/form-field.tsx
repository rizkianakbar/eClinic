import { cloneElement, isValidElement, type ReactNode } from 'react';
import { Label } from '@/components/ui/label';
import { useMessage } from '@/i18n/message';
import { cn } from '@/lib/utils';

type FormFieldProps = {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  className?: string;
  children: ReactNode;
};

export function FormField(props: FormFieldProps) {
  const message = useMessage();
  const { children, htmlFor } = props;
  const messageId = `${htmlFor}-message`;

  const control =
    isValidElement<{ id?: string; 'aria-describedby'?: string }>(children) && children.props.id === htmlFor
      ? cloneElement(children, { 'aria-describedby': children.props['aria-describedby'] ?? messageId })
      : children;

  return (
    <div className={cn('flex flex-col gap-1.5', props.className)}>
      <Label htmlFor={props.htmlFor}>{props.label}</Label>
      {control}
      {props.error ? (
        <p id={messageId} className="text-[0.8125rem] text-destructive">
          {message(props.error)}
        </p>
      ) : (
        props.hint && (
          <p id={messageId} className="text-xs text-muted-foreground first-letter:uppercase">
            {props.hint}
          </p>
        )
      )}
    </div>
  );
}
