import { RouteSkeleton } from '@/components/ui/RouteSkeleton';

export default function Loading() {
  return <RouteSkeleton shape="public" scene="signup" message="Preparing signup…" />;
}
