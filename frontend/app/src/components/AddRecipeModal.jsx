import { useState, useEffect } from "react";
import { API_URL } from "../api/api.js";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function AddRecipeModal({ onClose, refreshRecipes, recipe, mode }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [categories, setCategories] = useState([]);
  const [quantity, setQuantity] = useState("");
  const [recipeIngredients, setRecipeIngredients] = useState([]);
  const [ingredientName, setIngredientName] = useState("");
  const [image, setImage] = useState(null);
  const [existingImage, setExistingImage] = useState(null);
  const [newIngredients, setNewIngredients] = useState([]);
  const [imagePreview, setImagePreview] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    async function fetchCategories() {
      try {
        const response = await fetch(`${API_URL}/categories/`);

        if (!response.ok) {
          throw new Error("Failed to fetch categories.");
        }

        const data = await response.json();

        setCategories(data);
      } catch (error) {
        console.error(error);
        toast.error("Failed to load categories.");
      }
    }

    fetchCategories();
  }, []);

  useEffect(() => {
    if (mode === "create") {
      setTitle("");
      setDescription("");
      setInstructions("");
      setCategoryId("");
      setRecipeIngredients([]);
      setExistingImage(null);
      setImage(null);
      setImagePreview(null);
      setNewIngredients([]);
    }

    if (mode === "edit" && recipe) {
      setTitle(recipe.title);
      setDescription(recipe.description || "");
      setInstructions(recipe.instructions || "");
      setCategoryId(String(recipe.category_id));
      setNewIngredients([]);

      setRecipeIngredients(
        (recipe.ingredients || []).map((ingredient) => ({
          name: ingredient.ingredient_name,
          quantity: ingredient.quantity,
        })),
      );

      if (recipe.images?.length > 0) {
        setExistingImage(recipe.images[0].url);
      }
    }
  }, [mode, recipe]);

  useEffect(() => {
    if (!image) {
      setImagePreview(null);
      return;
    }

    const url = URL.createObjectURL(image);
    setImagePreview(url);

    return () => URL.revokeObjectURL(url);
  }, [image]);

  async function getIngredientId(name, token) {
    try {
      const response = await fetch(`${API_URL}/ingredients/`);

      if (!response.ok) {
        throw new Error("Failed to fetch ingredients.");
      }

      const ingredients = await response.json();

      const existingIngredient = ingredients.find(
        (ingredient) => ingredient.name.toLowerCase() === name.toLowerCase(),
      );

      if (existingIngredient) {
        return existingIngredient.id;
      }

      const createResponse = await fetch(`${API_URL}/ingredients/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: name,
        }),
      });

      if (!createResponse.ok) {
        throw new Error("Failed to create ingredient.");
      }

      const newIngredient = await createResponse.json();

      return newIngredient.id;
    } catch (error) {
      console.error(error);
      toast.error("Failed to process ingredient.");
      throw error;
    }
  }

  async function handleCreateRecipe() {
    if (!title || !instructions || !categoryId) {
      toast.error("Please fill all required fields.");
      return;
    }

    try {
      setIsSaving(true);
      const token = localStorage.getItem("token");

      const response = await fetch(`${API_URL}/recipes/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          description,
          instructions,
          category_id: Number(categoryId),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.detail || "Failed to create recipe.");
        return;
      }

      if (image) {
        const formData = new FormData();

        formData.append("file", image);

        const imageResponse = await fetch(
          `${API_URL}/recipes/${data.id}/images`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
            },
            body: formData,
          },
        );

        if (!imageResponse.ok) {
          toast.error("Recipe created, but image upload failed.");
          return;
        }
      }

      for (const ingredient of recipeIngredients) {
        const ingredientId = await getIngredientId(ingredient.name, token);

        const ingredientResponse = await fetch(
          `${API_URL}/recipes/${data.id}/ingredients`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              ingredient_id: ingredientId,
              quantity: ingredient.quantity,
            }),
          },
        );

        if (!ingredientResponse.ok) {
          toast.error("Recipe created, but adding ingredients failed.");
          return;
        }
      }

      toast.success("Recipe created successfully!");

      await refreshRecipes();

      onClose();
    } catch (error) {
      console.error(error);
      toast.error("Unable to connect to server.");
    } finally {
      setIsSaving(false);
    }
  }

  function addIngredient() {
    if (!ingredientName.trim() || !quantity.trim()) {
      toast.error("Enter ingredient and quantity.");
      return;
    }

    const newIngredient = {
      name: ingredientName.trim(),
      quantity: quantity.trim(),
    };

    setRecipeIngredients([...recipeIngredients, newIngredient]);

    if (mode === "edit") {
      setNewIngredients([...newIngredients, newIngredient]);
    }

    setIngredientName("");
    setQuantity("");
  }

  async function handleUpdateRecipe() {
    if (!title || !instructions || !categoryId) {
      toast.error("Please fill all required fields.");
      return;
    }

    try {
      setIsSaving(true);
      const token = localStorage.getItem("token");

      const response = await fetch(`${API_URL}/recipes/${recipe.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          description,
          instructions,
          category_id: Number(categoryId),
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        toast.error(data.detail || "Failed to update recipe.");
        return;
      }

      for (const ingredient of newIngredients) {
        const ingredientId = await getIngredientId(ingredient.name, token);

        const ingredientResponse = await fetch(
          `${API_URL}/recipes/${recipe.id}/ingredients`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              ingredient_id: ingredientId,
              quantity: ingredient.quantity,
            }),
          },
        );

        if (!ingredientResponse.ok) {
          toast.error("Recipe updated, but adding ingredients failed.");
          return;
        }
      }

      if (image) {
        if (recipe.images && recipe.images.length > 0) {
          const oldImageId = recipe.images[0].id;

          const deleteImageResponse = await fetch(
            `${API_URL}/recipe-images/${oldImageId}`,
            {
              method: "DELETE",
              headers: {
                Authorization: `Bearer ${token}`,
              },
            },
          );

          if (!deleteImageResponse.ok) {
            toast.error("Failed to remove old image.");
            return;
          }
        }

        const formData = new FormData();
        formData.append("file", image);

        const imageResponse = await fetch(
          `${API_URL}/recipes/${recipe.id}/images`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
            },
            body: formData,
          },
        );

        if (!imageResponse.ok) {
          toast.error("Recipe updated, but image upload failed.");
          return;
        }
      }

      await refreshRecipes();

      toast.success("Recipe updated successfully!");

      onClose();
    } catch (error) {
      console.error(error);
      toast.error("Unable to connect to server.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Dialog open={true} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto rounded-xl">
        <DialogHeader>
          <DialogTitle>
            {mode === "edit" ? "Update Recipe" : "Create Recipe"}
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-5 py-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="instructions">Instructions</Label>
            <Textarea
              id="instructions"
              rows={6}
              placeholder="Explain how to prepare recipe..."
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>

            <Select
              value={categoryId}
              onValueChange={(value) => setCategoryId(value)}
            >
              <SelectTrigger id="category" className="w-full">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>

              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={String(category.id)}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <div className="grid grid-cols-[1fr_8rem] gap-3">
              <div className="space-y-2">
                <Label htmlFor="ingredient">Ingredient</Label>
                <Input
                  id="ingredient"
                  placeholder="Example: Eggs"
                  value={ingredientName}
                  onChange={(e) => setIngredientName(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="quantity">Quantity</Label>
                <Input
                  id="quantity"
                  placeholder="3 or 200ml"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
              </div>
            </div>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="mt-2 w-fit"
              onClick={addIngredient}
            >
              + Add Ingredient
            </Button>
          </div>

          <div className="space-y-2">
            {recipeIngredients.map((ingredient, index) => (
              <div
                key={index}
                className="flex items-center justify-between rounded-lg border bg-muted px-4 py-2 text-sm"
              >
                <div>
                  <span className="font-medium">{ingredient.name}</span>
                  <span className="text-muted-foreground">
                    {" "}
                    — {ingredient.quantity}
                  </span>
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => {
                    setRecipeIngredients(
                      recipeIngredients.filter((_, i) => i !== index),
                    );

                    if (mode === "edit") {
                      setNewIngredients(
                        newIngredients.filter((_, i) => i !== index),
                      );
                    }
                  }}
                >
                  Remove
                </Button>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <Label htmlFor="image">Image</Label>

            <Input
              id="image"
              type="file"
              accept="image/*"
              onChange={(e) => setImage(e.target.files?.[0] || null)}
            />

            {imagePreview ? (
              <img
                src={imagePreview}
                alt="preview"
                className="mt-3 h-52 w-full rounded-xl object-cover"
              />
            ) : (
              existingImage && (
                <img
                  src={`${API_URL}${existingImage}`}
                  alt="recipe"
                  className="mt-3 h-52 w-full rounded-xl object-cover"
                />
              )
            )}
          </div>
        </div>

        <DialogFooter className="mt-4 gap-3">
          <Button variant="outline" disabled={isSaving} onClick={onClose}>
            Cancel
          </Button>

          <Button
            disabled={isSaving}
            onClick={mode === "edit" ? handleUpdateRecipe : handleCreateRecipe}
          >
            {isSaving
              ? "Saving..."
              : mode === "edit"
                ? "Update Recipe"
                : "Create Recipe"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default AddRecipeModal;
