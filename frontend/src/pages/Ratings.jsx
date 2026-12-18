import { Star } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "../api/api.js";
import UserRecipeCard from "../components/UserRecipeCard";
import { Input } from "@/components/ui/input";

function Ratings() {
  const [ratings, setRatings] = useState([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const [myRatings, recipes] = await Promise.all([
          api("/rating/me"),
          api("/recipes/"),
        ]);

        const byId = new Map(recipes.map((recipe) => [recipe.id, recipe]));

        setRatings(
          myRatings
            .filter((rating) => byId.has(rating.recipe_id))
            .map((rating) => ({
              ...rating,
              recipe: byId.get(rating.recipe_id),
            })),
        );
      } catch {
        toast.error("Failed to load your ratings.");
      }
    }

    load();
  }, []);

  const searchText = search.toLowerCase();
  const filteredRatings = ratings.filter(
    ({ recipe }) =>
      recipe.title.toLowerCase().includes(searchText) ||
      recipe.category_name?.toLowerCase().includes(searchText),
  );

  return (
    <div className="flex flex-col gap-7 p-3 sm:p-5">
      <div className="flex items-center gap-3">
        <Star className="h-7 w-7 fill-yellow-500 text-yellow-500" />
        <h1 className="text-3xl font-bold">Your Ratings</h1>
      </div>

      <Input
        className="h-12 text-base"
        type="search"
        placeholder="Search rated recipes..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="flex flex-col gap-5">
        {ratings.length === 0 ? (
          <p className="py-10 text-center text-muted-foreground">
            You haven't rated any recipes yet.
          </p>
        ) : filteredRatings.length === 0 ? (
          <p className="py-10 text-center text-muted-foreground">
            No matching recipes found.
          </p>
        ) : (
          filteredRatings.map((rating) => (
            <UserRecipeCard
              key={rating.id}
              recipeId={rating.recipe.id}
              title={rating.recipe.title}
              category={rating.recipe.category_name}
              extra={
                <div className="flex items-center gap-2">
                  <Star className="h-5 w-5 fill-yellow-500 text-yellow-500" />
                  Your Rating: {rating.value}/5
                </div>
              }
              from="ratings"
            />
          ))
        )}
      </div>
    </div>
  );
}

export default Ratings;
