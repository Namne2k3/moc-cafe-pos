import { Download } from 'lucide-react';
import { Button } from './Button';

export function ExportBtn({ onClick, label = 'Xuất CSV' }: { onClick: () => void; label?: string }) {
  return (
    <Button icon={Download} onClick={onClick}>
      {label}
    </Button>
  );
}
