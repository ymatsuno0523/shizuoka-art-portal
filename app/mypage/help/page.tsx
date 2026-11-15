import type { Metadata } from "next";
import InfoArticle, { InfoLink } from "@/app/mypage/InfoArticle";

export const metadata: Metadata = {
  title: "ヘルプ",
};

export default function HelpPage() {
  return (
    <InfoArticle title="ヘルプ">
      <p>
        ログインしなくても、イベント・施設・団体は閲覧できます。投稿や行きたい・保存はログインが必要です。登録はメール、またはGoogleアカウントでできます。メール登録の人は、ログイン画面の「パスワードを忘れた」から再設定できます。
      </p>
      <p>
        行きたいはイベントだけです。保存はイベント・施設・団体に使えます。マイページの「行きたい・保存」から外せます。一覧・マップ・カレンダーの絞り込みでも使えます。
      </p>
      <p>
        イベント詳細の「閲覧数」は、同じブラウザでは1日1回まで数え、投稿した本人の閲覧は含みません。0件のときは表示しません。
      </p>
      <p>
        自分の投稿は「投稿・登録」から編集・削除できます。イベントと施設のPDFは最大3件まで添付でき、リンクを押すと新しいタブで開きます。
      </p>
      <p>
        対象分野は <InfoLink href="/mypage/about">このサイトについて</InfoLink>
        、規約は <InfoLink href="/mypage/terms">利用規約</InfoLink>、個人情報は{" "}
        <InfoLink href="/mypage/privacy">プライバシーポリシー</InfoLink> を見てください。不備や掲載の間違いは{" "}
        <InfoLink href="/mypage/contact">お問い合わせ</InfoLink> から連絡できます。
      </p>
    </InfoArticle>
  );
}
