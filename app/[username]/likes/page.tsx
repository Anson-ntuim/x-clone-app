export default function LikesPage({
  params,
}: {
  params: { username: string };
}) {
  return (
    <main className="mx-auto max-w-2xl p-4">
      <h1 className="text-2xl font-semibold">Likes of @{params.username}</h1>
    </main>
  );
}
