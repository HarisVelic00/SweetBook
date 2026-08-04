import UserRecipeCard from "../components/UserRecipeCard";
import { API_URL } from "../api/api.js";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Star } from "lucide-react";

function Ratings() {
  const [ratings, setRatings] = useState([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function fetchRatings() {
      try {
        const token = localStorage.getItem("token");

        const response = await fetch(`${API_URL}/rating/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Failed to fetch ratings.");
        }

        const data = await response.json();

        const recipes = await Promise.all(
          data.map(async (rating) => {
            const recipeResponse = await fetch(
              `${API_URL}/recipes/${rating.recipe_id}`,
            );

            if (!recipeResponse.ok) {
              throw new Error("Failed to fetch recipe.");
            }

            const recipe = await recipeResponse.json();

            return {
              ...rating,
              recipe,
            };
          }),
        );

        setRatings(recipes);
      } catch (error) {
        console.error(error);
        toast.error("Failed to load your ratings.");
      }
    }

    fetchRatings();
  }, []);

  const filteredRatings = ratings.filter((rating) => {
    const searchText = search.toLowerCase();

    return (
      rating.recipe.title.toLowerCase().includes(searchText) ||
      rating.recipe.category_name?.toLowerCase().includes(searchText)
    );
  });

  return (
    <div className="flex flex-col gap-7 p-5">
      <div className="flex items-center gap-3">
        <Star className="h-7 w-7 text-yellow-500 fill-yellow-500" />
        <h1 className="text-3xl font-bold">Your Ratings</h1>
      </div>

      <Input
        className="h-12 text-base"
        type="text"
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
