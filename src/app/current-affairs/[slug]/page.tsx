import { reader } from "@/components/article/Library";
export const dynamic = "force-dynamic";
const { Page, generateMetadata } = reader("current_affairs");
export { generateMetadata };
export default Page;
