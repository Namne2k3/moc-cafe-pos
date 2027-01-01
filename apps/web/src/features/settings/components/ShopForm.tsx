import { type Shop } from '#shared/model';
import { settingsApi } from '@/features/settings/api/settings.api';
import { useBanks } from '@/features/settings/hooks/useSettingsQueries';
import { refreshSession } from '@/shared/api/query-client';
import { useAction } from '@/shared/hooks/useAction';
import { useCafe } from '@/shared/session/cafe-context';
import { Button } from '@/shared/ui/Button';
import { Banner } from '@/shared/ui/Feedback';
import { Form } from '@/shared/ui/Form';
import { Save } from 'lucide-react';
import { useState } from 'react';
import { BankSettings } from './BankSettings';
import { BookingSettings } from './BookingSettings';
import { OutputSettings } from './OutputSettings';
import { SaleSettings } from './SaleSettings';
import { ShopIdentity } from './ShopIdentity';

export function ShopForm() {
  const c = useCafe();
  const [s, set] = useState<Shop>(c.shop);
  const { data: banks } = useBanks(c.owner);
  const { busy, run } = useAction();
  const demo = c.session.mode === 'demo';
  const disabled = !c.owner;
  async function save() {
    if (await run(settingsApi.save, s, 'Đã lưu cài đặt quán')) await refreshSession();
  }
  return (
    <Form submit={save}>
      {disabled && <Banner tone="blue">Chỉ chủ quán có thể thay đổi cấu hình.</Banner>}
      <fieldset disabled={disabled} className="settings-grid">
        <div className="stack">
          <ShopIdentity s={s} set={set} />
          <SaleSettings s={s} set={set} />
        </div>
        <div className="stack">
          <BookingSettings s={s} set={set} />
          <BankSettings demo={demo} s={s} set={set} banks={banks} />
          <OutputSettings s={s} set={set} />
        </div>
      </fieldset>
      {c.owner && (
        <div className="actions justify-content-end">
          <Button onClick={() => set(c.shop)}>Đặt lại</Button>
          <Button type="submit" icon={Save} variant="green" busy={busy}>
            Lưu cài đặt
          </Button>
        </div>
      )}
    </Form>
  );
}
