export type MessageValues = Record<string, string | number>;

export function keyed(key: string, values: MessageValues) {
  return `${key}|${JSON.stringify(values)}`;
}

export function unkey(message: string): [string, MessageValues | undefined] {
  const bar = message.indexOf('|{');

  if (bar === -1) return [message, undefined];

  try {
    return [message.slice(0, bar), JSON.parse(message.slice(bar + 1)) as MessageValues];
  } catch {
    return [message, undefined];
  }
}
