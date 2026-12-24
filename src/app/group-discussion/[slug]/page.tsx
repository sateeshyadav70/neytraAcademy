import { reader } from "@/components/article/Library";
export const dynamic = "force-dynamic";
const { Page, generateMetadata } = reader("group_discussion");
export { generateMetadata };
export default Page;
