import { ChefHat, Plus, SearchX } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "../api/api.js";
import AddRecipeModal from "../components/AddRecipeModal";
import RecipeCard from "../components/RecipeCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "rating", label: "Best rated" },
  { value: "popular", label: "Most saved" },
  { value: "title", label: "Title A-Z" },
];

function Recipes() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [recipes, setRecipes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [sort, setSort] = useState("newest");
  const [reloadKey, setReloadKey] = useState(0);

  // Wait until the user stops typing before asking the server.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    api("/categories/")
      .then(setCategories)
      .catch(() => toast.error("Failed to load categories."));
  }, []);

  useEffect(() => {
    const params = new URLSearchParams({ sort });
    if (debouncedSearch) params.set("q", debouncedSearch);
    if (categoryId !== "all") params.set("category_id", categoryId);

    let ignore = false;

    api(`/recipes/?${params}`)
      .then((data) => {
        if (!ignore) setRecipes(data);
      })
      .catch(() => toast.error("Failed to load recipes."))
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    // If the filters change again before this answer arrives, drop it.
    return () => {
      ignore = true;
    };
  }, [debouncedSearch, categoryId, sort, reloadKey]);

  const hasFilters = debouncedSearch || categoryId !== "all";

  function clearFilters() {
    setSearch("");
    setCategoryId("all");
  }

  return (
    <div className="flex flex-col gap-6 p-3 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <ChefHat className="h-7 w-7 text-primary" />
          <h1 className="text-3xl font-bold">Recipes</h1>
        </div>

        <Button className="gap-2" onClick={() => setIsModalOpen(true)}>
          <Plus className="h-5 w-5" />
          New Recipe
        </Button>
      </div>

      <div className="flex flex-col gap-3 md:flex-row">
        <Input
          className="h-12 flex-1 text-base"
          type="search"
          placeholder="Search by title, description or category..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <Select
          value={categoryId}
          onValueChange={setCategoryId}
          items={[
            { value: "all", label: "All categories" },
            ...categories.map((c) => ({ value: String(c.id), label: c.name })),
          ]}
        >
          <SelectTrigger className="h-12 w-full md:w-52" aria-label="Category">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((category) => (
              <SelectItem key={category.id} value={String(category.id)}>
                {category.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={sort} onValueChange={setSort} items={SORT_OPTIONS}>
          <SelectTrigger className="h-12 w-full md:w-48" aria-label="Sort by">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {loading ? (
          <p className="col-span-full text-center text-muted-foreground">
            Loading recipes...
          </p>
        ) : recipes.length === 0 ? (
          <div className="col-span-full flex flex-col items-center gap-3 py-10 text-muted-foreground">
            <SearchX className="h-8 w-8" />
            <p>
              {hasFilters ? "No matching recipes found." : "No recipes yet."}
            </p>
            {hasFilters && (
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            )}
          </div>
        ) : (
          recipes.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))
        )}
      </div>

      {isModalOpen && (
        <AddRecipeModal
          mode="create"
          onClose={() => setIsModalOpen(false)}
          refreshRecipes={() => setReloadKey((key) => key + 1)}
        />
      )}
    </div>
  );
}

export default Recipes;
