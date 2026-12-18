import { Heart } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "../api/api.js";
import UserRecipeCard from "../components/UserRecipeCard";
import { Input } from "@/components/ui/input";

function Favorites() {
  const [favorites, setFavorites] = useState([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    api("/favorites/")
      .then(setFavorites)
      .catch(() => toast.error("Failed to load your favorites."));
  }, []);

  const searchText = search.toLowerCase();
  const filteredFavorites = favorites.filter(
    ({ recipe }) =>
      recipe.title.toLowerCase().includes(searchText) ||
      recipe.category_name?.toLowerCase().includes(searchText),
  );

  return (
    <div className="flex flex-col gap-7 p-3 sm:p-5">
      <div className="flex items-center gap-3">
        <Heart className="h-7 w-7 fill-red-500 text-red-500" />
        <h1 className="text-3xl font-bold">Your Favorites</h1>
      </div>

      <Input
        className="h-12 text-base"
        type="search"
        placeholder="Search favorite recipes..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="flex flex-col gap-5">
        {favorites.length === 0 ? (
          <p className="py-10 text-center text-muted-foreground">
            You have no favorite recipes.
          </p>
        ) : filteredFavorites.length === 0 ? (
          <p className="py-10 text-center text-muted-foreground">
            No matching recipes found.
          </p>
        ) : (
          filteredFavorites.map((favorite) => (
            <UserRecipeCard
              key={favorite.id}
              recipeId={favorite.recipe.id}
              title={favorite.recipe.title}
              category={favorite.recipe.category_name}
              extra={
                <div className="flex items-center gap-2">
                  <Heart className="h-5 w-5 fill-red-500 text-red-500" />
                  Favorite
                </div>
              }
              from="favorites"
            />
          ))
        )}
      </div>
    </div>
  );
}

export default Favorites;
