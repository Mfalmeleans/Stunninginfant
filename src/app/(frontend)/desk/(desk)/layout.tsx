import SideNav from "./side-nav";
import TopBar from "./top-bar";

export const metadata = {
  title: "Social desk",
  robots: { index: false, follow: false },
};

export default function DeskLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[100svh] bg-void text-ink">
      <SideNav />
      <div className="lg:pl-[236px]">
        <TopBar />
        <main className="px-4 pb-20 pt-6 md:px-8">{children}</main>
      </div>
    </div>
  );
}
