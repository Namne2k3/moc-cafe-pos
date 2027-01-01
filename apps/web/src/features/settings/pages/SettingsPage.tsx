import { PageHead } from '@/shared/ui/Layout';
import { Tabs } from '@/shared/ui/Navigation';
import { useSearchParams } from 'react-router-dom';
import { AuditTable } from '../components/AuditTable';
import { Connections } from '../components/Connections';
import { JobList } from '../components/JobList';
import { ShopForm } from '../components/ShopForm';

export default function Settings() {
  const [params, set] = useSearchParams();
  const tab = params.get('tab') || 'shop';
  return (
    <>
      <PageHead title="Cài đặt" sub="Quản lý quán, kết nối và nhật ký hoạt động" />
      <Tabs
        value={tab}
        onChange={(v) => set({ tab: v })}
        items={[
          ['shop', 'Quán'],
          ['connect', 'Kết nối'],
          ['jobs', 'In & hóa đơn'],
          ['audit', 'Nhật ký'],
        ]}
      />
      {tab === 'connect' ? (
        <Connections />
      ) : tab === 'jobs' ? (
        <JobList />
      ) : tab === 'audit' ? (
        <AuditTable />
      ) : (
        <ShopForm />
      )}
    </>
  );
}
