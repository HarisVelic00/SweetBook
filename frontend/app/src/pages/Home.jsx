import Sidebar from "../components/Sidebar";
import { Outlet } from "react-router-dom";

function Home() {
  return (
    <div className="flex min-h-screen gap-5 bg-secondary p-5">
      <Sidebar />

      <main className="flex-1 overflow-y-auto rounded-xl border bg-card p-5 shadow-xl">
        <Outlet />
      </main>
    </div>
  );
}

export default Home;
