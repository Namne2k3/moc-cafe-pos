import { Search, X } from 'lucide-react';
import { IconButton } from './Button';

export function SearchBox({
  value,
  onValue,
  placeholder = 'Tìm kiếm…',
  autoFocus = false,
}: {
  value: string;
  onValue: (s: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  return (
    <label className="search-box">
      <Search size={18} />
      <input
        aria-label={placeholder}
        autoFocus={autoFocus}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onValue(e.target.value)}
      />
      {value && <IconButton label="Xóa tìm kiếm" icon={X} size="sm" onClick={() => onValue('')} />}
    </label>
  );
}
