import { createFileRoute } from "@tanstack/react-router";
import PublicPresskitPage from "@/features/presskit/PublicPresskitPage";

export const Route = createFileRoute("/presskit/$token")({
  ssr: false,
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Presskit — UNK Music" },
      { name: "description", content: "Presskit oficial de artista UNK Music." },
      { property: "og:title", content: "Presskit — UNK Music" },
      { property: "og:description", content: "Presskit oficial de artista UNK Music." },
    ],
  }),
  component: PresskitRoute,
});

function PresskitRoute() {
  const { token } = Route.useParams();
  return <PublicPresskitPage token={token} />;
}
