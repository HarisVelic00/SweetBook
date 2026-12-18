import { Menu } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { Button } from "@/components/ui/button";

function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const scrollRef = useRef(null);
  const { pathname } = useLocation();

  // Only the content box scrolls, so start at the top on every new page.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div className="flex h-dvh gap-5 overflow-hidden bg-secondary p-3 sm:p-5">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />

      <main
        ref={scrollRef}
        className="min-w-0 flex-1 overflow-y-auto rounded-xl border bg-card p-2 shadow-xl sm:p-5"
      >
        <div className="sticky top-0 z-10 -mx-2 -mt-2 mb-2 flex items-center gap-3 bg-card p-3 lg:hidden">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </Button>
          <span className="text-xl font-bold">SweetBook</span>
        </div>

        <Outlet />
      </main>
    </div>
  );
}

export default Home;
