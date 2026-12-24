import { redirect } from "next/navigation";
export default async function Legacy({ params }: { params: Promise<{ slug: string }> }) {
  redirect("/practice/" + encodeURIComponent((await params).slug));
}
