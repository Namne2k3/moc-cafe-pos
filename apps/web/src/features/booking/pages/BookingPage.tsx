import { useParams } from 'react-router-dom';
import { SelectSlot } from '../components/SelectSlot';
import { Status } from '../components/Status';

export default function Booking() {
  const { token } = useParams();
  return (
    <main className="booking-page">
      <div className="booking-box">{token ? <Status token={token} /> : <SelectSlot />}</div>
    </main>
  );
}
