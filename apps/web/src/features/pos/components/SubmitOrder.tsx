import { useCafe } from '@/shared/session/cafe-context';
import { Button } from '@/shared/ui/Button';
import { Send, Wallet } from 'lucide-react';

type Props = { cannotSend: boolean; create: (pay: boolean) => Promise<void>; busy: boolean };

export function SubmitOrder({ cannotSend, create, busy }: Props) {
  const c = useCafe();
  return (
    <div className="order-actions">
      <Button
        variant={c.till ? 'tinted' : 'green'}
        size="lg"
        icon={Send}
        disabled={cannotSend}
        onClick={() => void create(false)}
      >
        Gửi pha chế
      </Button>
      {c.till && (
        <Button
          variant="green"
          size="lg"
          icon={Wallet}
          busy={busy}
          disabled={cannotSend}
          onClick={() => void create(true)}
        >
          Thu tiền
        </Button>
      )}
    </div>
  );
}
