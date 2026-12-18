import { BookOpen, Heart, LogOut, ShoppingBasket, Star, X } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { clearToken } from "../api/api";
import { Button } from "@/components/ui/button";

const links = [
  { to: "recipes", label: "Recipes", icon: BookOpen },
  { to: "favorites", label: "Favorites", icon: Heart },
  { to: "ratings", label: "Ratings", icon: Star },
  { to: "shopping-list", label: "Shopping list", icon: ShoppingBasket },
];

// On large screens this is a fixed column. On phones it is a drawer that
// slides in from the left; `open` and `onClose` control it.
function Sidebar({ open, onClose }) {
  const navigate = useNavigate();

  function handleLogout() {
    clearToken();
    toast.success("Logged out.");
    navigate("/");
  }

  const linkClasses = ({ isActive }) =>
    `flex w-full items-center gap-3 rounded-xl px-5 py-4 text-lg font-medium transition-colors ${
      isActive
        ? "bg-accent text-accent-foreground"
        : "hover:bg-accent hover:text-accent-foreground"
    }`;

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col justify-between border-r bg-card p-5 shadow-xl transition-transform lg:static lg:z-auto lg:w-65 lg:translate-x-0 lg:rounded-xl lg:border ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col gap-10">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold">SweetBook</h1>
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={onClose}
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          <nav className="flex flex-col">
            {links.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={linkClasses}
                onClick={onClose}
              >
                <Icon className="h-5 w-5" />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>

        <Button size="lg" onClick={handleLogout} className="w-full">
          <LogOut className="h-5 w-5" />
          Logout
        </Button>
      </aside>
    </>
  );
}

export default Sidebar;
