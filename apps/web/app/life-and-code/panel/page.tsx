import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { blogPath } from '../../../lib/life-code/content';
import { lifeCodeInMaintenance } from '../../../lib/life-code/maintenance';
import { LifePanel } from './panel';

export const metadata: Metadata = { title: 'Panel privado · Life & Code', robots: { index: false, follow: false } };
export default function PanelPage() {
  if (lifeCodeInMaintenance()) redirect(blogPath);
  return <LifePanel />;
}
