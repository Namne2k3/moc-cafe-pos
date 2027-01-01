import { useCafe } from '@/shared/session/cafe-context';
import { useSearchParams } from 'react-router-dom';
import { Register } from '../components/Register';

export default function Pos() {
  const [params] = useSearchParams();
  const { user } = useCafe();
  const table = params.get('ban');
  return <Register key={table || 'base'} table={table} scope={user.id + (table ? ':' + table : '')} />;
}
