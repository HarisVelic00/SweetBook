import { NavLink, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { BookOpen, Star, Heart, LogOut } from "lucide-react";

function Sidebar() {
  const navigate = useNavigate();

  function handleLogout() {
    localStorage.removeItem("token");
    navigate("/");
  }

  const linkClasses = ({ isActive }) =>
    `flex w-full items-center gap-3 rounded-xl px-5 py-5 text-lg font-medium transition-colors ${
      isActive
        ? "bg-accent text-accent-foreground"
        : "hover:bg-accent hover:text-accent-foreground"
    }`;

  return (
    <aside className="flex w-65 flex-col justify-between rounded-xl border bg-card p-5 shadow-xl">
      <div className="flex flex-col gap-10">
        <h1 className="text-center text-2xl font-bold">Menu</h1>

        <nav className="flex flex-col">
          <NavLink to="recipes" className={linkClasses}>
            <BookOpen className="h-5 w-5" />
            Recipes
          </NavLink>

          <NavLink to="ratings" className={linkClasses}>
            <Star className="h-5 w-5" />
            Ratings
          </NavLink>

          <NavLink to="favorites" className={linkClasses}>
            <Heart className="h-5 w-5" />
            Favorites
          </NavLink>
        </nav>
      </div>

      <Button size="lg" onClick={handleLogout} className="w-full">
        <LogOut className="h-5 w-5" />
        Logout
      </Button>
    </aside>
  );
}

export default Sidebar;
