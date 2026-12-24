import { reader } from "@/components/article/Library";
export const dynamic = "force-dynamic";
const { Page, generateMetadata } = reader("interview_questions");
export { generateMetadata };
export default Page;
