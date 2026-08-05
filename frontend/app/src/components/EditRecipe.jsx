import { useParams } from "react-router-dom";
import { API_URL } from "../api/api.js";
import { useState, useEffect } from "react";
import AddRecipeModal from "./AddRecipeModal.jsx";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

function EditRecipe() {
  const { id } = useParams();
  const [recipe, setRecipe] = useState(null);
  const navigate = useNavigate();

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
        console.log(error);
        toast.error("Failed to load recipe.");
      }
    }

    fetchRecipe();
  }, [id]);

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
