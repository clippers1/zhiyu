import type { Metadata, Viewport } from 'next';
import '../../../reader/styles.css';
import '../../../reader/mobile.css';
// The lazy reader components render HTML before their client chunks load.
// Include the diagram styles in the first response, including the SVG fallback.
import '../../../reader/components/report-comparison.css';
import '../../../reader/components/indicator-visual-lab.css';
import '../../../reader/components/visual-learning.css';

export const metadata: Metadata = { icons: { icon: { url: '/favicon.svg', type: 'image/svg+xml' } } };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#ffffff' };

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <html lang="zh-CN"><body>
    <noscript><p style={{ padding: '12px 20px', margin: 0 }}>正文、目录与来源可直接阅读；搜索、分享卡片与字号设置需要启用 JavaScript。</p></noscript>
    {children}
  </body></html>;
}
