import { placeholders, SkeletonLine } from './skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './table';

type Column = {
  label: string;
  className?: string;
  bar?: string;
};

type TableSkeletonProps = {
  columns: Column[];
  rows?: number;
  lines?: 1 | 2;
};

export function TableSkeleton(props: TableSkeletonProps) {
  return (
    <Table aria-hidden>
      <TableHeader>
        <TableRow>
          {props.columns.map((column) => (
            <TableHead key={column.label} className={column.className}>
              {column.label}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {placeholders(props.rows ?? 6).map((key) => (
          <TableRow key={key}>
            {props.columns.map((column, index) => (
              <TableCell key={column.label} className={column.className}>
                <span
                  className={column.className?.includes('text-right') ? 'flex flex-col items-end' : 'flex flex-col'}>
                  <SkeletonLine className={column.bar ?? 'w-24'} />
                  {props.lines === 2 && index === 0 && <SkeletonLine className="w-20" />}
                </span>
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
