import { SiteFooter, SiteNav } from "@/components/site-chrome";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <><SiteNav /><main>{children}</main><SiteFooter /></>;
}
