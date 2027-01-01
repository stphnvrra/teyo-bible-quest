import { RouteSkeleton } from '@/components/ui/RouteSkeleton';

export default function Loading() {
  return <RouteSkeleton shape="dashboard" message="Preparing your quest…" devotional="learning" shell />;
}
