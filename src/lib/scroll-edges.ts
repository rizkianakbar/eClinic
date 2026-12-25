export function markScrollEdges(row: HTMLElement) {
  row.toggleAttribute('data-more-start', row.scrollLeft > 1);
  row.toggleAttribute('data-more-end', row.scrollLeft + row.clientWidth < row.scrollWidth - 1);
}

export function revealInRow(row: HTMLElement, item: HTMLElement) {
  if (item.offsetLeft < row.scrollLeft || item.offsetLeft + item.offsetWidth > row.scrollLeft + row.clientWidth) {
    row.scrollLeft = item.offsetLeft - 24;
  }
}

export const SCROLL_EDGE_FADE =
  'data-more-end:mask-r-from-[calc(100%-2rem)] data-more-start:mask-l-from-[calc(100%-2rem)]';
