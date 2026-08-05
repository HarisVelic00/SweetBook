import { useNavigate, useParams, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { API_URL } from "../api/api.js";
import DeleteRecipeModal from "../components/DeleteRecipeModal.jsx";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Pencil, Trash2, Star, Heart } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

function RecipeDetails() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [recipe, setRecipe] = useState(null);
  const location = useLocation();
  const [favoriteCount, setFavoriteCount] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [userRating, setUserRating] = useState(0);
  const [averageRating, setAverageRating] = useState(0);
  const [ratingCount, setRatingsCount] = useState(0);
  const token = localStorage.getItem("token");
  const [showEdit, setShowEdit] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  useEffect(() => {
    async function fetchRecipe() {
      try {
        const response = await fetch(`${API_URL}/recipes/${id}`);

        if (!response.ok) {
          throw new Error("Failed to fetch recipe.");
        }

        const data = await response.json();

        setRecipe(data);
      } catch (error) {
        console.error(error);
        toast.error("Failed to load recipe.");
      }
    }

    async function fetchFavoriteCount() {
      try {
        const response = await fetch(`${API_URL}/favorites/recipe/${id}/count`);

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

    async function fetchComments() {
      try {
        const response = await fetch(`${API_URL}/comments/recipes/${id}`);

        if (!response.ok) {
          throw new Error("Failed to fetch comments.");
        }

        const data = await response.json();

        setComments(data);
      } catch (error) {
        console.error(error);
        toast.error("Failed to load comments.");
      }
    }

    async function checkFavoriteStatus() {
      try {
        const token = localStorage.getItem("token");

        const response = await fetch(`${API_URL}/favorites/`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Failed to fetch favorite status.");
        }

        const data = await response.json();

        const exists = data.some(
          (favorite) => favorite.recipe_id === Number(id),
        );

        setIsFavorite(exists);
      } catch (error) {
        console.error(error);
        toast.error("Failed to check favorite status.");
      }
    }

    async function fetchMyRatings() {
      try {
        const token = localStorage.getItem("token");

        const response = await fetch(`${API_URL}/rating/recipe/${id}/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.status === 404) {
          setUserRating(0);
          return;
        }

        if (!response.ok) {
          throw new Error("Failed to fetch user rating.");
        }

        const data = await response.json();
        setUserRating(data ? data.value : 0);
      } catch (error) {
        console.error(error);
        toast.error("Failed to load your rating.");
      }
    }

    async function fetchAverageRating() {
      try {
        const response = await fetch(`${API_URL}/rating/recipe/${id}/average`);

        if (!response.ok) {
          throw new Error("Failed to fetch average rating.");
        }
        const data = await response.json();

        setAverageRating(data.average);
        setRatingsCount(data.count);
      } catch (error) {
        console.error(error);
        toast.error("Failed to load recipe rating.");
      }
    }

    const token = localStorage.getItem("token");

    if (token) {
      const payload = JSON.parse(atob(token.split(".")[1]));
      setCurrentUser(payload);
    }

    fetchComments();
    fetchFavoriteCount();
    fetchRecipe();
    checkFavoriteStatus();
    fetchMyRatings();
    fetchAverageRating();
  }, [id]);

  if (!recipe) {
    return (
      <div className="flex items-center justify-center py-10 text-muted-foreground">
        Loading recipe...
      </div>
    );
  }

  async function toggleFavorite() {
    const token = localStorage.getItem("token");

    try {
      if (isFavorite) {
        const response = await fetch(`${API_URL}/favorites/${id}`, {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Failed to remove favorite.");
        }

        setIsFavorite(false);
        setFavoriteCount((prev) => Math.max(0, prev - 1));

        toast.success("Removed from favorites.");
      } else {
        const response = await fetch(`${API_URL}/favorites/`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            recipe_id: Number(id),
          }),
        });

        if (!response.ok) {
          throw new Error("Failed to add favorite.");
        }

        setIsFavorite(true);
        setFavoriteCount((prev) => prev + 1);

        toast.success("Added to favorites.");
      }
    } catch (error) {
      console.error(error);
      toast.error("Favorite action failed.");
    }
  }

  async function addComment() {
    if (!commentText.trim()) {
      toast.error("Comment cannot be empty.");
      return;
    }

    try {
      const token = localStorage.getItem("token");

      const response = await fetch(`${API_URL}/comments/recipes/${id}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          text: commentText,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to add comment.");
      }

      const newComment = await response.json();
      setComments((prev) => [...prev, newComment]);
      setCommentText("");

      toast.success("Comment added.");
    } catch (error) {
      console.error(error);
      toast.error("Failed to add comment.");
    }
  }

  async function deleteComment(commentId) {
    const token = localStorage.getItem("token");

    try {
      const response = await fetch(`${API_URL}/comments/${commentId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to delete comment.");
      }

      setComments((prev) => prev.filter((comment) => comment.id !== commentId));

      toast.success("Comment deleted.");
    } catch (error) {
      console.error(error);
      toast.error("Failed to delete comment.");
    }
  }

  async function rateRecipe(value) {
    try {
      let response;

      if (!userRating) {
        response = await fetch(`${API_URL}/rating/`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            value,
            recipe_id: Number(id),
          }),
        });
      } else {
        response = await fetch(`${API_URL}/rating/${id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            value,
          }),
        });
      }

      if (!response.ok) {
        throw new Error("Failed to save rating.");
      }

      setUserRating(value);

      const averageResponse = await fetch(
        `${API_URL}/rating/recipe/${id}/average`,
      );

      if (!averageResponse.ok) {
        throw new Error("Failed to refresh rating.");
      }

      const averageData = await averageResponse.json();

      setAverageRating(averageData.average);
      setRatingsCount(averageData.count);

      toast.success("Rating saved.");
    } catch (error) {
      console.error(error);
      toast.error("Failed to save rating.");
    }
  }

  async function deleteRecipe() {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch(`${API_URL}/recipes/${recipe.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to delete recipe.");
      }

      toast.success("Recipe deleted successfully.");

      setShowDeleteModal(false);

      navigate("/home/recipes");
    } catch (error) {
      console.error(error);
      toast.error("Failed to delete recipe.");
    }
  }

  return (
    <div className="flex flex-col gap-7 p-5">
      <Button
        variant="outline"
        className="w-fit gap-2"
        onClick={() => {
          if (location.state?.from === "favorites") {
            navigate("/home/favorites");
          } else if (location.state?.from === "ratings") {
            navigate("/home/ratings");
          } else {
            navigate("/home/recipes");
          }
        }}
      >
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
          alt={recipe.title || "Recipe image"}
          className="h-[300px] w-full rounded-xl object-cover"
        />
      ) : (
        <div className="flex h-[300px] w-full items-center justify-center rounded-xl bg-muted text-muted-foreground">
          No image available
        </div>
      )}

      {Number(currentUser?.sub) === recipe.user_id && (
        <div className="flex gap-3">
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => navigate(`/home/recipes/${id}/edit`)}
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
          <CardTitle>Instructions</CardTitle>
        </CardHeader>

        <CardContent>
          <p className="whitespace-pre-line leading-7 text-muted-foreground">
            {recipe.instructions || "No instructions available."}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Ingredients</CardTitle>
        </CardHeader>

        <CardContent>
          {recipe.ingredients?.length ? (
            <ul className="list-inside list-disc space-y-2">
              {recipe.ingredients.map((ingredient) => (
                <li key={ingredient.id}>
                  {ingredient.quantity} {ingredient.ingredient_name}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">No ingredients added yet.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your Rating</CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="flex gap-2">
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
              {ratingCount > 0
                ? `${averageRating} (${ratingCount} ratings)`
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
              {favoriteCount}{" "}
              {favoriteCount === 1 ? "person has" : "people have"} saved this
              recipe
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

                  {Number(currentUser?.sub) === comment.user_id && (
                    <Button
                      variant="ghost"
                      size="icon"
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
