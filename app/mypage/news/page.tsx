import type { Metadata } from "next";
import Link from "next/link";
import MypageSubpage from "@/app/mypage/MypageSubpage";
import { NEWS_ARTICLES, formatNewsDate } from "@/lib/news";

export const metadata: Metadata = {
  title: "お知らせ",
};

export default function NewsPage() {
  return (
    <MypageSubpage title="お知らせ">
      {NEWS_ARTICLES.length === 0 ? (
        <p className="text-sm text-zinc-500">まだお知らせはありません。</p>
      ) : (
        <ul className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
          {NEWS_ARTICLES.map((article) => (
            <li key={article.slug}>
              <Link
                href={`/mypage/news/${article.slug}`}
                className="block px-3 py-3 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900"
              >
                <p className="text-xs text-zinc-500">{formatNewsDate(article.date)}</p>
                <p className="mt-0.5 text-sm font-semibold leading-snug">{article.title}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </MypageSubpage>
  );
}
