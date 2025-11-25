export default function ReplyPage({
  params,
}: {
  params: { postId: string; replyId: string };
}) {
  return (
    <main className="mx-auto max-w-2xl p-4">
      <h1 className="text-2xl font-semibold">
        Reply {params.replyId} of Post {params.postId}
      </h1>
    </main>
  );
}
