import { reader } from "@/components/article/Library";
export const dynamic = "force-dynamic";
const { Page, generateMetadata } = reader("technical_interview");
export { generateMetadata };
export default Page;
