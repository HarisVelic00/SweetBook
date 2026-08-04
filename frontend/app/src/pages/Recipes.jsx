import RecipeCard from "../components/RecipeCard";
import AddRecipeModal from "../components/AddRecipeModal";
import { useState, useEffect } from "react";
import { API_URL } from "../api/api.js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChefHat, Plus } from "lucide-react";
import { toast } from "sonner";

function Recipes() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [recipes, setRecipes] = useState([]);
  const [search, setSearch] = useState("");

  async function fetchRecipes() {
    try {
      const response = await fetch(`${API_URL}/recipes/`);

      if (!response.ok) {
        throw new Error("Failed to fetch recipes.");
      }

      const data = await response.json();

      setRecipes(data);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load recipes.");
    }
  }

  useEffect(() => {
    fetchRecipes();
  }, []);

  const filteredRecipes = recipes.filter((recipe) => {
    const searchText = search.toLowerCase();

    return (
      recipe.title.toLowerCase().includes(searchText) ||
      recipe.category_name?.toLowerCase().includes(searchText)
    );
  });

  return (
    <div className="flex flex-col gap-7 p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ChefHat className="h-7 w-7 text-primary" />
          <h1 className="text-3xl font-bold">Recipes</h1>
        </div>

        <Button className="gap-2" onClick={() => setIsModalOpen(true)}>
          <Plus className="h-5 w-5" />
          New Recipe
        </Button>
      </div>

      <Input
        className="h-12 text-base"
        type="text"
        placeholder="Search recipes..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {recipes.length === 0 ? (
          <p className="col-span-full text-center text-muted-foreground">
            No recipes yet.
          </p>
        ) : filteredRecipes.length === 0 ? (
          <p className="col-span-full text-center text-muted-foreground">
            No matching recipes found.
          </p>
        ) : (
          filteredRecipes.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))
        )}
      </div>

      {isModalOpen && (
        <AddRecipeModal
          onClose={() => setIsModalOpen(false)}
          refreshRecipes={fetchRecipes}
        />
      )}
    </div>
  );
}

export default Recipes;
