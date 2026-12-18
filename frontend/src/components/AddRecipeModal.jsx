import { useEffect, useMemo, useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { API_URL, api } from "../api/api.js";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const recipeSchema = z.object({
  title: z.string().trim().min(1, "Title is required.").max(255),
  description: z.string().trim(),
  instructions: z.string().trim().min(1, "Instructions are required."),
  categoryId: z.string().min(1, "Category is required."),
  servings: z
    .number({ error: "Enter the number of servings." })
    .int("Servings must be a whole number.")
    .min(1, "At least 1 serving.")
    .max(100, "At most 100 servings."),

  // Only used for the "add ingredient" row, not sent anywhere.
  ingredientName: z.string(),
  quantity: z.string(),

  ingredients: z
    .array(
      z.object({
        // Set for ingredients that are already saved on the server.
        recipeIngredientId: z.number().optional(),
        name: z.string().trim().min(1, "Ingredient is required."),
        quantity: z.string().trim().min(1, "Quantity is required."),
      }),
    )
    .min(1, "Add at least one ingredient."),
});

const EMPTY_FORM = {
  title: "",
  description: "",
  instructions: "",
  categoryId: "",
  servings: 4,
  ingredientName: "",
  quantity: "",
  ingredients: [],
};

// Used for both creating (mode="create") and editing (mode="edit") a recipe.
function AddRecipeModal({ onClose, refreshRecipes, recipe, mode }) {
  const [categories, setCategories] = useState([]);
  const [image, setImage] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const existingImage = recipe?.images?.[0]?.url ?? null;

  const form = useForm({
    resolver: zodResolver(recipeSchema),
    defaultValues:
      mode === "edit" && recipe
        ? {
            ...EMPTY_FORM,
            title: recipe.title,
            description: recipe.description || "",
            instructions: recipe.instructions || "",
            categoryId: String(recipe.category_id),
            servings: recipe.servings,
            ingredients: recipe.ingredients.map((ingredient) => ({
              recipeIngredientId: ingredient.id,
              name: ingredient.ingredient_name,
              quantity: ingredient.quantity ?? "",
            })),
          }
        : EMPTY_FORM,
  });

  // "keyName" because every ingredient already has a field called "id" in
  // spirit; this keeps react-hook-form's own key out of our data.
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "ingredients",
    keyName: "key",
  });

  useEffect(() => {
    api("/categories/")
      .then(setCategories)
      .catch(() => toast.error("Failed to load categories."));
  }, []);

  const imagePreview = useMemo(
    () => (image ? URL.createObjectURL(image) : null),
    [image],
  );

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  async function uploadImage(recipeId) {
    const formData = new FormData();
    formData.append("file", image);
    await api(`/recipes/${recipeId}/images`, { method: "POST", formData });
  }

  async function saveNewIngredient(recipeId, ingredient) {
    // The server reuses an ingredient that already exists with this name.
    const saved = await api("/ingredients/", {
      method: "POST",
      body: { name: ingredient.name },
    });

    await api(`/recipes/${recipeId}/ingredients`, {
      method: "POST",
      body: { ingredient_id: saved.id, quantity: ingredient.quantity },
    });
  }

  function recipePayload(values) {
    return {
      title: values.title,
      description: values.description,
      instructions: values.instructions,
      category_id: Number(values.categoryId),
      servings: values.servings,
    };
  }

  async function handleCreateRecipe(values) {
    setIsSaving(true);
    let created = null;

    try {
      created = await api("/recipes/", {
        method: "POST",
        body: recipePayload(values),
      });

      for (const ingredient of values.ingredients) {
        await saveNewIngredient(created.id, ingredient);
      }

      if (image) await uploadImage(created.id);

      toast.success("Recipe created successfully!");
      refreshRecipes();
      onClose();
    } catch (error) {
      // Do not leave a half-finished recipe behind.
      if (created) {
        await api(`/recipes/${created.id}`, { method: "DELETE" }).catch(
          () => {},
        );
      }
      toast.error(error.message);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleUpdateRecipe(values) {
    setIsSaving(true);

    try {
      await api(`/recipes/${recipe.id}`, {
        method: "PUT",
        body: recipePayload(values),
      });

      const kept = new Map(
        values.ingredients
          .filter((ingredient) => ingredient.recipeIngredientId)
          .map((ingredient) => [ingredient.recipeIngredientId, ingredient]),
      );

      for (const saved of recipe.ingredients) {
        const edited = kept.get(saved.id);

        if (!edited) {
          await api(`/recipe-ingredients/${saved.id}`, { method: "DELETE" });
        } else if (edited.quantity !== (saved.quantity ?? "")) {
          await api(`/recipe-ingredients/${saved.id}`, {
            method: "PUT",
            body: { quantity: edited.quantity },
          });
        }
      }

      for (const ingredient of values.ingredients) {
        if (!ingredient.recipeIngredientId) {
          await saveNewIngredient(recipe.id, ingredient);
        }
      }

      if (image) {
        await uploadImage(recipe.id);
        if (recipe.images?.length > 0) {
          await api(`/recipe-images/${recipe.images[0].id}`, {
            method: "DELETE",
          });
        }
      }

      toast.success("Recipe updated successfully!");
      refreshRecipes();
      onClose();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsSaving(false);
    }
  }

  function addIngredient() {
    const name = form.getValues("ingredientName").trim();
    const quantity = form.getValues("quantity").trim();

    if (!name || !quantity) {
      toast.error("Enter ingredient and quantity.");
      return;
    }

    append({ name, quantity });
    form.setValue("ingredientName", "");
    form.setValue("quantity", "");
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

                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    items={categories.map((c) => ({
                      value: String(c.id),
                      label: c.name,
                    }))}
                  >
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

            <Controller
              name="servings"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="servings">Servings</FieldLabel>

                  <Input
                    id="servings"
                    type="number"
                    min={1}
                    max={100}
                    className="w-32"
                    value={field.value}
                    onChange={(e) =>
                      field.onChange(
                        e.target.value === "" ? "" : Number(e.target.value),
                      )
                    }
                    aria-invalid={fieldState.invalid}
                  />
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
                        placeholder="200 g or 1/2 cup"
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
                  key={ingredient.key}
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
                accept="image/jpeg,image/png,image/webp"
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
