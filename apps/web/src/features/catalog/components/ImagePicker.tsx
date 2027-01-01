import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import { Photo } from '@/shared/ui/Photo';
import { Upload } from 'lucide-react';
import type { RefObject } from 'react';
import { type NewProduct } from '../lib/product-draft';

type Props = {
  open: (value: boolean) => void;
  fileRef: RefObject<HTMLInputElement | null>;
  setImage: (file?: File) => Promise<void>;
  uploading: boolean;
  set: (value: NewProduct) => void;
  form: NewProduct;
};

export function ImagePicker({ open, fileRef, setImage, uploading, set, form }: Props) {
  return (
    <Modal title="Ảnh món" onClose={() => open(false)}>
      <div className="stack">
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          onChange={async (e) => {
            await setImage(e.target.files?.[0]);
            open(false);
          }}
        />
        <Button icon={Upload} busy={uploading} onClick={() => fileRef.current?.click()}>
          Tải ảnh lên · tối đa 5 MB
        </Button>
        <div className="photo-picker">
          {Array.from({ length: 16 }, (_, i) => '/photos/' + (i + 1) + '.webp').map((src) => (
            <button
              aria-label={'Dùng ảnh ' + src}
              key={src}
              onClick={() => {
                set({ ...form, photo: src });
                open(false);
              }}
              type="button"
            >
              <Photo src={src} size="100%" />
            </button>
          ))}
        </div>
        <Button
          variant="light"
          onClick={() => {
            set({ ...form, photo: '' });
            open(false);
          }}
        >
          Bỏ ảnh
        </Button>
      </div>
    </Modal>
  );
}
