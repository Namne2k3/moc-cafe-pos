import { type ReactNode } from 'react';

export type Children = { children?: ReactNode };

export type Close = { onClose: () => void };

export type Tone = 'green' | 'mint' | 'red' | 'blue' | 'amber' | 'gray' | 'violet' | 'brown';
