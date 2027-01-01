import { RouteSkeleton } from '@/components/ui/RouteSkeleton';

export default function Loading() {
  return <RouteSkeleton shape="form" message="Loading settings…" shell />;
}
