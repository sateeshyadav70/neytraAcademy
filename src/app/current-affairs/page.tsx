import { library } from "@/components/article/Library";
export const dynamic = "force-dynamic";
const { Page, generateMetadata } = library("current_affairs");
export { generateMetadata };
export default Page;
