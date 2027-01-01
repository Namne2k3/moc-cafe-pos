import { kitchenStates, states } from '#shared/model';
import { OrderModal } from '@/features/orders/components/OrderModal';
import { useKitchenOrders } from '@/features/orders/hooks/useOrdersQueries';
import { Button, IconButton } from '@/shared/ui/Button';
import { Banner, Empty, Loading } from '@/shared/ui/Feedback';
import { PageHead } from '@/shared/ui/Layout';
import { Chip, stateTone } from '@/shared/ui/Status';
import { Coffee, Maximize, Minimize, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { KitchenCard } from '../components/KitchenCard';

export default function Kitchen() {
  const { data, error } = useKitchenOrders();
  const [selected, set] = useState<string>();
  const [now, tick] = useState(Date.now());
  const [sound, toggle] = useState(false);
  const [wide, expand] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const previous = useRef<Set<string> | null>(null);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 15000);
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') expand(false);
    };
    window.addEventListener('keydown', key);
    return () => {
      clearInterval(timer);
      window.removeEventListener('keydown', key);
      void audio.current?.close();
    };
  }, []);
  useEffect(() => {
    if (!data) return;
    const ids = new Set(data.orders.map((o) => o.id));
    const fresh = data.orders.some(
      (o) => o.state === 'queued' && previous.current && !previous.current.has(o.id),
    );
    if (fresh && sound && audio.current) {
      const ac = audio.current,
        osc = ac.createOscillator(),
        gain = ac.createGain();
      osc.frequency.value = 760;
      gain.gain.setValueAtTime(0.13, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.38);
      osc.connect(gain).connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + 0.4);
    }
    previous.current = ids;
  }, [data, sound]);
  return (
    <div className={'stack loose kitchen-screen' + (wide ? ' focus-mode' : '')}>
      <PageHead title="Quầy pha chế" sub={(data?.total || 0) + ' đơn tại quầy · Ưu tiên đơn đến trước'}>
        <Button
          icon={sound ? Volume2 : VolumeX}
          onClick={() => {
            if (!audio.current) audio.current = new AudioContext();
            void audio.current.resume();
            toggle(!sound);
          }}
        >
          {sound ? 'Đã bật chuông' : 'Bật chuông'}
        </Button>
        <IconButton
          label={wide ? 'Thu nhỏ' : 'Mở rộng'}
          icon={wide ? Minimize : Maximize}
          variant="plain"
          onClick={() => expand(!wide)}
        />
      </PageHead>
      {data && data.total > data.orders.length && (
        <Banner>
          Hiển thị {data.orders.length} đơn đến trước. Còn {data.total - data.orders.length} đơn tiếp
          theo trong Đơn hàng.
        </Banner>
      )}
      {!data ? (
        <Loading error={error} />
      ) : (
        <div className="grid3 kitchen-board">
          {kitchenStates.map((s) => {
            const rows = data.orders.filter((o) => o.state === s);
            return (
              <section key={s} className={'kitchen-lane tone-' + stateTone[s]}>
                <div className="lane-head">
                  <h2>
                    <i />
                    {states[s]}
                  </h2>
                  <Chip tone={stateTone[s]}>{rows.length}</Chip>
                </div>
                {rows.length ? (
                  rows.map((o) => (
                    <KitchenCard key={o.id} order={o} onClick={() => set(o.id)} now={now} />
                  ))
                ) : (
                  <Empty icon={Coffee} title="Không có đơn" />
                )}
              </section>
            );
          })}
        </div>
      )}
      {selected && <OrderModal orderId={selected} onClose={() => set(undefined)} />}
    </div>
  );
}
