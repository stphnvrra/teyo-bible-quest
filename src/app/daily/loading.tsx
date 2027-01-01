import { RouteSkeleton } from '@/components/ui/RouteSkeleton';

export default function Loading() {
  return <RouteSkeleton shape="lobby" message="Loading today’s challenge…" shell />;
}
