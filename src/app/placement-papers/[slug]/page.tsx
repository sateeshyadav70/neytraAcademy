import { reader } from "@/components/article/Library";
export const dynamic = "force-dynamic";
const { Page, generateMetadata } = reader("placement_paper");
export { generateMetadata };
export default Page;
