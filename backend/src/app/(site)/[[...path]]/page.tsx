import { notFound, permanentRedirect } from 'next/navigation';
import { loadPage, pageJsonLd, pageMetadata } from '../../../site';
import Reader from '../Reader';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
type Props = {
  params: Promise<{ path?: string[] }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};
const pathname = async (props: Props) => '/' + ((await props.params).path || []).join('/');
const readQuery = async (props: Props) => {
  const raw = props.searchParams ? (await props.searchParams)?.q : undefined;
  const first = Array.isArray(raw) ? raw[0] : raw;
  return typeof first === 'string' ? first.trim().slice(0, 200) : '';
};

const readCoReadSearch = async (props: Props) => {
  const sp = props.searchParams ? await props.searchParams : undefined;
  if (!sp) return '';
  const params = new URLSearchParams();
  for (const [key, raw] of Object.entries(sp)) {
    if (!['terms', 'compare', 'q', 'sample', 'check'].includes(key)) {
      params.set('invalid', '1');
      continue;
    }
    const first = Array.isArray(raw) ? raw[0] : raw;
    if (typeof first !== 'string') continue;
    if (Array.isArray(raw) || first.length > 300) params.set('invalid', '1');
    params.set(key, first.slice(0, 300));
  }
  const str = params.toString();
  return str ? `?${str}` : '';
};

export async function generateMetadata(props: Props) {
  const path = await pathname(props);
  const search = path === '/coread' ? await readCoReadSearch(props) : '';
  return pageMetadata(await loadPage(path, search ? { search } : undefined));
}
export default async function Page(props: Props) {
  const path = await pathname(props);
  if (path === '/map') permanentRedirect('/');
  if (path === '/organs') permanentRedirect('/organs/heart');
  const query = path === '/indicators' ? await readQuery(props) : '';
  const search = path === '/coread' ? await readCoReadSearch(props) : '';
  const options = query ? { query } : search ? { search } : undefined;
  const page = await loadPage(path, options);
  if (!page) notFound();
  const jsonLd = pageJsonLd(page);
  return <>
    {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />}
    <Reader initialRoute={page.route} runtime={page.runtime} preloaded={page.preloaded} />
  </>;
}
