import { RouteSkeleton } from '@/components/ui/RouteSkeleton';

export default function Loading() {
  return <RouteSkeleton shape="collection" message="Loading achievements…" shell />;
}
