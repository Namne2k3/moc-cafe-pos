import { paymentLabels, states, type Order } from '#shared/model';
import { type Children, type Tone } from './types';

export function Chip({
  children,
  tone = 'gray',
  dot = false,
}: { tone?: Tone; dot?: boolean } & Children) {
  return (
    <span className={'chip tone-' + tone}>
      {dot && <i />}
      {children}
    </span>
  );
}

export const stateTone: Record<Order['state'], Tone> = {
  pending: 'amber',
  queued: 'blue',
  making: 'amber',
  ready: 'green',
  served: 'green',
  cancelled: 'red',
};

export function State({ value }: { value: Order['state'] }) {
  return (
    <Chip tone={stateTone[value]} dot>
      {states[value]}
    </Chip>
  );
}

export function Paid({ value }: { value: Order['payment'] }) {
  return (
    <Chip tone={value === 'paid' ? 'green' : value === 'unpaid' ? 'amber' : 'gray'} dot>
      {paymentLabels[value]}
    </Chip>
  );
}
