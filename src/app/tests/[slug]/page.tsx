import { redirect } from "next/navigation";
export default async function Legacy({ params }: { params: Promise<{ slug: string }> }) {
  redirect("/online-test/" + encodeURIComponent((await params).slug));
}
