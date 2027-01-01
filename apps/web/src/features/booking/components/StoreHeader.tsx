import { type BookingSlots } from '#shared/model';
import { Logo } from '@/shared/ui/Logo';
import { MapPin, Phone } from 'lucide-react';
import { useEffect } from 'react';

export function StoreHeader({ store }: { store: Pick<BookingSlots, 'name' | 'address' | 'phone'> }) {
  useEffect(() => {
    document.title = 'Đặt bàn · ' + store.name;
  }, [store.name]);
  return (
    <div className="booking-hero">
      <Logo small />
      <div>
        <h1>{store.name}</h1>
        {!!store.address && (
          <div>
            <MapPin size={16} />
            {store.address}
          </div>
        )}
        {!!store.phone && (
          <div>
            <Phone size={16} />
            {store.phone}
          </div>
        )}
      </div>
    </div>
  );
}
