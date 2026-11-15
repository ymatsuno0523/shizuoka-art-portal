export type NewsArticle = {
  slug: string;
  title: string;
  date: string;
  body: string[];
};

/** 運営お知らせ。新しい記事を上に足す。 */
export const NEWS_ARTICLES: NewsArticle[] = [
  {
    slug: "sns-facebook",
    title: "施設・団体のSNSにFacebook欄を追加しました",
    date: "2026-11-15",
    body: [
      "施設・団体の登録・編集画面で、SNSにFacebookのURLを登録できるようになりました。",
      "Instagram・X・LINEに加え、Facebookを使っている施設・団体の方は、必要に応じてご利用ください。",
      "すでに登録済みの施設・団体は、編集画面から追加できます。",
    ],
  },
];

export function getNewsArticle(slug: string) {
  return NEWS_ARTICLES.find((article) => article.slug === slug) ?? null;
}

export function formatNewsDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return value;
  return `${year}年${month}月${day}日`;
}
