import type { Metadata } from 'next';
import './globals.css';
import Sidebar from '@/components/layout/sidebar';

export const metadata: Metadata = {
  title: 'SQE Quality System',
  description: '供应商质量工程师 · 质量管理系统',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body>
        <div className="flex min-h-screen">
          <Sidebar />
          <main className="ml-[220px] flex-1 p-5">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
