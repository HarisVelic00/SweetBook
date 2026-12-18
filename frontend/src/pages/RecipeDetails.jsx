import {
  ArrowLeft,
  Heart,
  Minus,
  Pencil,
  Plus,
  ShoppingBasket,
  Star,
  Trash2,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { API_URL, api, getCurrentUserId } from "../api/api.js";
import DeleteRecipeModal from "../components/DeleteRecipeModal.jsx";
import { scaleQuantity } from "../lib/scale.js";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

function RecipeDetails() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const recipeId = Number(id);
  const currentUserId = getCurrentUserId();

  const [recipe, setRecipe] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [userRating, setUserRating] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [servings, setServings] = useState(null);

  // The recipe carries its own rating and favorite numbers, so it is loaded
  // again after every change instead of keeping separate copies in state.
  const loadRecipe = useCallback(async () => {
    const data = await api(`/recipes/${recipeId}`);
    setRecipe(data);
    setServings((current) => current ?? data.servings);
  }, [recipeId]);

  useEffect(() => {
    async function load() {
      try {
        const [, commentList, myRating, favorites] = await Promise.all([
          loadRecipe(),
          api(`/comments/recipes/${recipeId}`),
          api(`/rating/recipe/${recipeId}/me`),
          api("/favorites/"),
        ]);

        setComments(commentList);
        setUserRating(myRating ? myRating.value : 0);
        setIsFavorite(favorites.some((f) => f.recipe_id === recipeId));
      } catch (error) {
        toast.error(
          error.status === 404 ? "Recipe not found." : "Failed to load recipe.",
        );
      }
    }

    load();
  }, [recipeId, loadRecipe]);

  if (!recipe) {
    return (
      <div className="flex items-center justify-center py-10 text-muted-foreground">
        Loading recipe...
      </div>
    );
  }

  const factor = servings / recipe.servings;
  const isOwner = currentUserId === recipe.user_id;

  function goBack() {
    const from = location.state?.from;
    navigate(
      from === "favorites" || from === "ratings"
        ? `/home/${from}`
        : "/home/recipes",
    );
  }

  async function toggleFavorite() {
    try {
      if (isFavorite) {
        await api(`/favorites/${recipeId}`, { method: "DELETE" });
        toast.success("Removed from favorites.");
      } else {
        await api("/favorites/", {
          method: "POST",
          body: { recipe_id: recipeId },
        });
        toast.success("Added to favorites.");
      }
      setIsFavorite(!isFavorite);
      await loadRecipe();
    } catch (error) {
      toast.error(error.message);
    }
  }

  async function rateRecipe(value) {
    try {
      if (userRating) {
        await api(`/rating/${recipeId}`, { method: "PUT", body: { value } });
      } else {
        await api("/rating/", {
          method: "POST",
          body: { value, recipe_id: recipeId },
        });
      }
      setUserRating(value);
      await loadRecipe();
      toast.success("Rating saved.");
    } catch (error) {
      toast.error(error.message);
    }
  }

  async function addComment() {
    if (!commentText.trim()) {
      toast.error("Comment cannot be empty.");
      return;
    }

    try {
      const created = await api(`/comments/recipes/${recipeId}`, {
        method: "POST",
        body: { text: commentText },
      });
      setComments((previous) => [created, ...previous]);
      setCommentText("");
      toast.success("Comment added.");
    } catch (error) {
      toast.error(error.message);
    }
  }

  async function deleteComment(commentId) {
    try {
      await api(`/comments/${commentId}`, { method: "DELETE" });
      setComments((previous) => previous.filter((c) => c.id !== commentId));
      toast.success("Comment deleted.");
    } catch (error) {
      toast.error(error.message);
    }
  }

  async function deleteRecipe() {
    try {
      await api(`/recipes/${recipeId}`, { method: "DELETE" });
      toast.success("Recipe deleted.");
      navigate("/home/recipes");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setShowDeleteModal(false);
    }
  }

  async function addToShoppingList() {
    const items = recipe.ingredients.map((ingredient) => ({
      name: ingredient.ingredient_name,
      quantity: scaleQuantity(ingredient.quantity, factor) || null,
      recipe_id: recipe.id,
    }));

    try {
      await api("/shopping-list/", { method: "POST", body: { items } });
      toast.success(
        `Added ${items.length} ingredients for ${servings} servings.`,
        {
          action: {
            label: "Open list",
            onClick: () => navigate("/home/shopping-list"),
          },
        },
      );
    } catch (error) {
      toast.error(error.message);
    }
  }

  return (
    <div className="flex flex-col gap-7 p-3 sm:p-5">
      <Button variant="outline" className="w-fit gap-2" onClick={goBack}>
        <ArrowLeft className="h-4 w-4" />
        Back
      </Button>

      <div className="flex flex-col gap-1">
        <h1 className="text-4xl font-bold">{recipe.title}</h1>
        <p className="text-lg text-muted-foreground">
          {recipe.category_name || "Uncategorized"}
        </p>
      </div>

      {recipe.images?.length > 0 ? (
        <img
          src={`${API_URL}${recipe.images[0].url}`}
          alt={recipe.title}
          className="h-[300px] w-full rounded-xl object-cover"
        />
      ) : (
        <div className="flex h-[300px] w-full items-center justify-center rounded-xl bg-muted text-muted-foreground">
          No image available
        </div>
      )}

      {isOwner && (
        <div className="flex gap-3">
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => navigate(`/home/recipes/${recipeId}/edit`)}
          >
            <Pencil className="h-4 w-4" />
            Edit Recipe
          </Button>

          <Button
            variant="destructive"
            className="gap-2"
            onClick={() => setShowDeleteModal(true)}
          >
            <Trash2 className="h-4 w-4" /> Delete Recipe
          </Button>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Description</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="leading-7 text-muted-foreground">
            {recipe.description || "No description available."}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Ingredients</CardTitle>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3">
              <Users className="h-5 w-5 text-muted-foreground" />
              <Button
                variant="outline"
                size="icon"
                aria-label="Fewer servings"
                disabled={servings <= 1}
                onClick={() => setServings((s) => Math.max(1, s - 1))}
              >
                <Minus className="h-4 w-4" />
              </Button>
              <span
                className="min-w-24 text-center font-medium"
                data-testid="servings"
              >
                {servings} {servings === 1 ? "serving" : "servings"}
              </span>
              <Button
                variant="outline"
                size="icon"
                aria-label="More servings"
                disabled={servings >= 100}
                onClick={() => setServings((s) => Math.min(100, s + 1))}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            {servings !== recipe.servings && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setServings(recipe.servings)}
              >
                Reset to {recipe.servings}
              </Button>
            )}
          </div>

          {recipe.ingredients?.length ? (
            <>
              <ul className="list-inside list-disc space-y-2">
                {recipe.ingredients.map((ingredient) => (
                  <li key={ingredient.id}>
                    <span className="font-medium">
                      {scaleQuantity(ingredient.quantity, factor)}
                    </span>{" "}
                    {ingredient.ingredient_name}
                  </li>
                ))}
              </ul>

              <Button
                variant="secondary"
                className="gap-2"
                onClick={addToShoppingList}
              >
                <ShoppingBasket className="h-4 w-4" />
                Add to shopping list
              </Button>
            </>
          ) : (
            <p className="text-muted-foreground">No ingredients added yet.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Instructions</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="whitespace-pre-line leading-7 text-muted-foreground">
            {recipe.instructions}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Rating</CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="flex gap-2" aria-label="Your rating">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                onClick={() => rateRecipe(star)}
                className={`h-8 w-8 cursor-pointer transition-transform hover:scale-110 ${
                  star <= userRating
                    ? "fill-yellow-400 text-yellow-400"
                    : "text-muted-foreground"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2 text-muted-foreground">
            <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
            <span>
              {recipe.rating_count > 0
                ? `${recipe.average_rating} (${recipe.rating_count} ${
                    recipe.rating_count === 1 ? "rating" : "ratings"
                  })`
                : "No ratings yet"}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Favorites</CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Heart className="h-5 w-5 fill-red-500 text-red-500" />
            <span>
              {recipe.favorite_count}{" "}
              {recipe.favorite_count === 1 ? "person has" : "people have"} saved
              this recipe
            </span>
          </div>

          <Button
            onClick={toggleFavorite}
            variant={isFavorite ? "destructive" : "default"}
            className="gap-2"
          >
            <Heart className={`h-4 w-4 ${isFavorite ? "fill-current" : ""}`} />
            {isFavorite ? "Remove from favorites" : "Add to favorites"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Leave a Comment</CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          <Textarea
            placeholder="Write your comment..."
            rows={4}
            maxLength={500}
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
          />
          <Button onClick={addComment}>Post Comment</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Comments</CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          {comments.length === 0 ? (
            <p className="text-muted-foreground">No comments yet.</p>
          ) : (
            comments.map((comment) => (
              <div key={comment.id} className="rounded-lg border bg-card p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-semibold">{comment.user.username}</span>

                  {currentUserId === comment.user_id && (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Delete comment"
                      onClick={() => deleteComment(comment.id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </div>

                <p className="text-muted-foreground">{comment.text}</p>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <DeleteRecipeModal
        open={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={deleteRecipe}
      />
    </div>
  );
}

export default RecipeDetails;
