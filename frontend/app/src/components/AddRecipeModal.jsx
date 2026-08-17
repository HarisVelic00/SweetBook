import { useState, useEffect } from "react";
import { API_URL } from "../api/api.js";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useFieldArray } from "react-hook-form";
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
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Label } from "@/components/ui/label";

const recipeSchema = z.object({
  title: z.string().trim().min(1, "Title is required."),
  description: z.string().trim(),
  instructions: z.string().trim().min(1, "Instructions are required."),
  categoryId: z.string().min(1, "Category is required."),

  ingredientName: z.string(),
  quantity: z.string(),

  ingredients: z
    .array(
      z.object({
        name: z.string().trim().min(1, "Ingredient is required."),
        quantity: z.string().trim().min(1, "Quantity is required."),
      }),
    )
    .min(1, "Add at least one ingredient."),
});

function AddRecipeModal({ onClose, refreshRecipes, recipe, mode }) {
  const [categories, setCategories] = useState([]);
  const [image, setImage] = useState(null);
  const [existingImage, setExistingImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [newIngredients, setNewIngredients] = useState([]);

  const form = useForm({
    resolver: zodResolver(recipeSchema),
    defaultValues: {
      title: "",
      description: "",
      instructions: "",
      categoryId: "",
      ingredientName: "",
      quantity: "",
      ingredients: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "ingredients",
  });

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
      form.reset({
        title: "",
        description: "",
        instructions: "",
        categoryId: "",
        ingredientName: "",
        quantity: "",
        ingredients: [],
      });
      setNewIngredients([]);
      setExistingImage(null);
      setImage(null);
      setImagePreview(null);
    }

    if (mode === "edit" && recipe) {
      form.reset({
        title: recipe.title,
        description: recipe.description || "",
        instructions: recipe.instructions || "",
        categoryId: String(recipe.category_id),
        ingredientName: "",
        quantity: "",
        ingredients: (recipe.ingredients || []).map((ingredient) => ({
          name: ingredient.ingredient_name,
          quantity: ingredient.quantity,
        })),
      });
      setNewIngredients([]);
      if (recipe.images?.length > 0) {
        setExistingImage(recipe.images[0].url);
      } else {
        setExistingImage(null);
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

  async function handleCreateRecipe(values) {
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
          title: values.title,
          description: values.description,
          instructions: values.instructions,
          category_id: Number(values.categoryId),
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

      for (const ingredient of values.ingredients) {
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
    const ingredientName = form.getValues("ingredientName").trim();
    const quantity = form.getValues("quantity").trim();

    if (!ingredientName || !quantity) {
      toast.error("Enter ingredient and quantity.");
      return;
    }

    const newIngredient = {
      name: ingredientName,
      quantity: quantity,
    };

    append(newIngredient);

    if (mode === "edit") {
      setNewIngredients((previous) => [...previous, newIngredient]);
    }

    form.setValue("ingredientName", "");
    form.setValue("quantity", "");
  }

  async function handleUpdateRecipe(values) {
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
          title: values.title,
          description: values.description,
          instructions: values.instructions,
          category_id: Number(values.categoryId),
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

        <form
          onSubmit={form.handleSubmit(
            mode === "edit" ? handleUpdateRecipe : handleCreateRecipe,
          )}
        >
          <div className="flex flex-col gap-5 py-4">
            <Controller
              name="title"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="title">Title</FieldLabel>

                  <Input
                    {...field}
                    id="title"
                    aria-invalid={fieldState.invalid}
                  />

                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <Controller
              name="description"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="description">Description</FieldLabel>

                  <Textarea
                    {...field}
                    id="description"
                    rows={3}
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <Controller
              name="instructions"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="instructions">Instructions</FieldLabel>

                  <Textarea
                    {...field}
                    id="instructions"
                    rows={6}
                    placeholder="Explain how to prepare recipe..."
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <Controller
              name="categoryId"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="category">Category</FieldLabel>

                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger
                      id="category"
                      className="w-full"
                      aria-invalid={fieldState.invalid}
                    >
                      <SelectValue placeholder="Select category"></SelectValue>
                    </SelectTrigger>

                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem
                          key={category.id}
                          value={String(category.id)}
                        >
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <div className="space-y-2">
              <div className="grid grid-cols-[1fr_8rem] gap-3">
                <div className="space-y-2">
                  <Label htmlFor="ingredient">Ingredient</Label>

                  <Controller
                    name="ingredientName"
                    control={form.control}
                    render={({ field }) => (
                      <Input
                        {...field}
                        id="ingredient"
                        placeholder="Example: Eggs"
                      />
                    )}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="quantity">Quantity</Label>
                  <Controller
                    name="quantity"
                    control={form.control}
                    render={({ field }) => (
                      <Input
                        {...field}
                        id="quantity"
                        placeholder="3 or 200ml"
                      />
                    )}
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
              {fields.map((ingredient, index) => (
                <div
                  key={ingredient.id}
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
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => remove(index)}
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>

            {form.formState.errors.ingredients && (
              <FieldError errors={[form.formState.errors.ingredients]} />
            )}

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
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={onClose}
            >
              Cancel
            </Button>

            <Button type="submit" disabled={isSaving}>
              {isSaving
                ? "Saving..."
                : mode === "edit"
                  ? "Update Recipe"
                  : "Create Recipe"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default AddRecipeModal;
