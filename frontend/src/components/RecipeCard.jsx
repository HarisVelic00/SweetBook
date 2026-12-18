import { Heart, Star } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { API_URL } from "../api/api";

function RecipeCard({ recipe }) {
  const navigate = useNavigate();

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
          alt={recipe.title}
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
        <p className="line-clamp-2 text-muted-foreground">
          {recipe.description || "No description available."}
        </p>
      </div>

      <div className="flex items-center justify-between px-5 pb-5 text-sm text-muted-foreground">
        <div className="flex items-center gap-1">
          <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
          <span>
            {recipe.rating_count > 0
              ? `${recipe.average_rating} (${recipe.rating_count})`
              : "No ratings"}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <Heart className="h-4 w-4 fill-red-500 text-red-500" />
          <span>{recipe.favorite_count}</span>
        </div>
      </div>
    </div>
  );
}

export default RecipeCard;
