import type { Report } from '#shared/model';
import { usePlans } from '@/features/plans/hooks/usePlansQueries';
import { Loading } from '@/shared/ui/Feedback';
import { type Close } from '@/shared/ui/types';
import { Editor } from './PlanEditor';

export default function Planner({ report, onClose }: { report: Report } & Close) {
  const { data, error } = usePlans();
  if (!data) return <Loading error={error} />;
  return <Editor plans={data} report={report} onClose={onClose} />;
}
