export const SOAP_FIELDS = [
  { name: 'subjective', letter: 'S' },
  { name: 'objective', letter: 'O' },
  { name: 'assessment', letter: 'A' },
  { name: 'plan', letter: 'P' },
] as const;

export const EXAM_VIEWER_ROLES = ['doctor', 'nurse', 'owner'] as const;
