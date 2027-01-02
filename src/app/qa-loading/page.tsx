import { notFound } from 'next/navigation';
import { LoadingFixture } from './fixture';

export default function LoadingQaPage() {
  // This visual test harness is unavailable in normal development and production.
  if (process.env.TEYO_E2E !== '1') notFound();
  return <LoadingFixture />;
}
