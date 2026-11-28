import type { Metadata } from 'next';
import { SupportPage } from '@/components/support-page';

export const metadata: Metadata = { title: '고객지원' };

export default function Page() {
  return <SupportPage lang="ko" base="/ko" />;
}
