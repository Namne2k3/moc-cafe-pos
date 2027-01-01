import { useParams } from 'react-router-dom';
import { GuestMenu } from '../components/GuestMenu';
import { Tracker } from '../components/Tracker';

export default function Guest() {
  const { token, tracking } = useParams();
  if (tracking) return <Tracker tracking={tracking} />;
  return <GuestMenu token={token!} key={token} />;
}
