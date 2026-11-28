import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal-page';
import { TERMS } from '@/lib/legal-content';

export const metadata: Metadata = { title: TERMS.en.title };

export default function Page() {
  return <LegalPage doc={TERMS.en} />;
}
