import { useNavigate } from "react-router-dom";
import { API_URL } from "../api/api";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Star, Heart } from "lucide-react";

function RecipeCard({ recipe }) {
  const navigate = useNavigate();
  const [favoriteCount, setFavoriteCount] = useState(0);
  const [averageRating, setAverageRating] = useState(0);
  const [ratingCount, setRatingCount] = useState(0);

  useEffect(() => {
    async function fetchFavoriteCount() {
      try {
        const response = await fetch(
          `${API_URL}/favorites/recipe/${recipe.id}/count`,
        );

        if (!response.ok) {
          throw new Error("Failed to fetch favorite count.");
        }

        const data = await response.json();

        setFavoriteCount(data);
      } catch (error) {
        console.error(error);
        toast.error("Failed to load favorite count.");
      }
    }

    async function fetchRating() {
      try {
        const response = await fetch(
          `${API_URL}/rating/recipe/${recipe.id}/average`,
        );

        if (!response.ok) {
          throw new Error("Failed to fetch recipe rating.");
        }

        const data = await response.json();

        setAverageRating(data.average);
        setRatingCount(data.count);
      } catch (error) {
        console.error(error);
        toast.error("Failed to load recipe rating.");
      }
    }

    fetchRating();
    fetchFavoriteCount();
  }, [recipe.id]);

  return (
    <div
      className="cursor-pointer overflow-hidden rounded-xl border bg-card text-card-foreground transition-all hover:-translate-y-1 hover:border-primary hover:shadow-md"
      onClick={() =>
        navigate(`/home/recipes/${recipe.id}`, { state: { from: "recipes" } })
      }
    >
      {recipe.images?.length > 0 ? (
        <img
          src={`${API_URL}${recipe.images[0].url}`}
          alt={recipe.title || "Recipe image"}
          className="h-56 w-full object-cover"
        />
      ) : (
        <div className="flex h-56 w-full items-center justify-center bg-muted text-muted-foreground">
          No image available
        </div>
      )}

      <div className="space-y-1 p-5">
        <h2 className="text-xl font-semibold">{recipe.title}</h2>
        <p className="text-sm text-muted-foreground">
          {recipe.category_name || "Uncategorized"}
        </p>
      </div>

      <div className="px-5 pb-5">
        <p className="text-muted-foreground">
          {recipe.description || "No description available."}
        </p>
      </div>

      <div className="flex items-center justify-between px-5 pb-5 text-sm text-muted-foreground">
        <div className="flex items-center gap-1">
          <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
          <span>
            {ratingCount > 0
              ? `${averageRating} (${ratingCount})`
              : "No ratings"}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <Heart className="h-4 w-4 fill-red-500 text-red-500" />
          <span>{favoriteCount}</span>
        </div>
      </div>
    </div>
  );
}

export default RecipeCard;
