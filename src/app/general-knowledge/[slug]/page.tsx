import { reader } from "@/components/article/Library";
export const dynamic = "force-dynamic";
const { Page, generateMetadata } = reader("general_knowledge");
export { generateMetadata };
export default Page;
