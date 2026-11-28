import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal-page';
import { PRIVACY } from '@/lib/legal-content';

export const metadata: Metadata = { title: PRIVACY.ko.title };

export default function Page() {
  return <LegalPage doc={PRIVACY.ko} />;
}
