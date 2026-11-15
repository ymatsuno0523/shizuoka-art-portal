import type { Metadata } from "next";
import { notFound } from "next/navigation";
import HistoryBack from "@/app/components/HistoryBack";
import {
  NEWS_ARTICLES,
  formatNewsDate,
  getNewsArticle,
} from "@/lib/news";

export function generateStaticParams() {
  return NEWS_ARTICLES.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = getNewsArticle(slug);
  if (!article) return { title: "お知らせ" };
  return { title: article.title };
}

export default async function NewsArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getNewsArticle(slug);
  if (!article) notFound();

  return (
    <main className="px-4 py-6">
      <HistoryBack href="/mypage/news">← お知らせ</HistoryBack>
      <p className="mt-3 text-xs text-zinc-500">{formatNewsDate(article.date)}</p>
      <h1 className="mt-1 mb-4 text-lg font-bold leading-snug">{article.title}</h1>
      <div className="space-y-3 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
        {article.body.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </main>
  );
}
