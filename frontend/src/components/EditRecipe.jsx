import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { api, getCurrentUserId } from "../api/api.js";
import AddRecipeModal from "./AddRecipeModal.jsx";

function EditRecipe() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [recipe, setRecipe] = useState(null);

  useEffect(() => {
    api(`/recipes/${id}`)
      .then((data) => {
        // Only the owner can edit (the server checks this too).
        if (data.user_id !== getCurrentUserId()) {
          toast.error("You can only edit your own recipes.");
          navigate(`/home/recipes/${id}`, { replace: true });
          return;
        }
        setRecipe(data);
      })
      .catch(() => {
        toast.error("Failed to load recipe.");
        navigate("/home/recipes", { replace: true });
      });
  }, [id, navigate]);

  if (!recipe) {
    return <div className="flex justify-center py-10">Loading recipe...</div>;
  }

  return (
    <AddRecipeModal
      recipe={recipe}
      mode="edit"
      onClose={() => navigate(`/home/recipes/${id}`)}
      refreshRecipes={() => {}}
    />
  );
}

export default EditRecipe;
