import Sidebar from "../components/Sidebar";
import { Outlet } from "react-router-dom";

function Home() {
  return (
    <div className="flex h-screen gap-5 p-5">
      <Sidebar />

      <main className="flex-1 overflow-y-auto rounded-xl bg-white p-5">
        <Outlet />
      </main>
    </div>
  );
}

export default Home;
