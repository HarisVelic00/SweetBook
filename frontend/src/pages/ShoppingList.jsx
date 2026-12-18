import { ShoppingBasket, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "../api/api.js";
import { Button } from "@/components/ui/button";

function ShoppingList() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("/shopping-list/")
      .then(setItems)
      .catch(() => toast.error("Failed to load your shopping list."))
      .finally(() => setLoading(false));
  }, []);

  async function toggle(item) {
    try {
      const updated = await api(`/shopping-list/${item.id}`, {
        method: "PATCH",
        body: { checked: !item.checked },
      });
      // Ticked items go to the bottom, like the server sorts them.
      setItems((previous) =>
        previous
          .map((i) => (i.id === updated.id ? updated : i))
          .sort((a, b) => Number(a.checked) - Number(b.checked) || a.id - b.id),
      );
    } catch (error) {
      toast.error(error.message);
    }
  }

  async function remove(item) {
    try {
      await api(`/shopping-list/${item.id}`, { method: "DELETE" });
      setItems((previous) => previous.filter((i) => i.id !== item.id));
      toast.success(`Removed ${item.name}.`);
    } catch (error) {
      toast.error(error.message);
    }
  }

  async function clear(checkedOnly) {
    try {
      await api(`/shopping-list/?checked_only=${checkedOnly}`, {
        method: "DELETE",
      });
      setItems((previous) =>
        checkedOnly ? previous.filter((i) => !i.checked) : [],
      );
      toast.success(
        checkedOnly ? "Removed ticked items." : "Shopping list cleared.",
      );
    } catch (error) {
      toast.error(error.message);
    }
  }

  const checkedCount = items.filter((item) => item.checked).length;

  return (
    <div className="flex flex-col gap-7 p-3 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <ShoppingBasket className="h-7 w-7 text-primary" />
          <h1 className="text-3xl font-bold">Shopping list</h1>
        </div>

        {items.length > 0 && (
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={checkedCount === 0}
              onClick={() => clear(true)}
            >
              Remove ticked ({checkedCount})
            </Button>
            <Button variant="outline" size="sm" onClick={() => clear(false)}>
              Clear all
            </Button>
          </div>
        )}
      </div>

      {loading ? (
        <p className="text-muted-foreground">Loading...</p>
      ) : items.length === 0 ? (
        <p className="py-10 text-center text-muted-foreground">
          Your list is empty. Open a recipe and choose "Add to shopping list".
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-4 rounded-lg border bg-card px-4 py-3"
            >
              <input
                type="checkbox"
                className="h-5 w-5 cursor-pointer accent-primary"
                checked={item.checked}
                onChange={() => toggle(item)}
                aria-label={`Got ${item.name}`}
              />

              <div
                className={`flex-1 ${item.checked ? "text-muted-foreground line-through" : ""}`}
              >
                <span className="font-medium">{item.quantity}</span> {item.name}
                {item.recipe_title && (
                  <span className="block text-sm text-muted-foreground no-underline">
                    for {item.recipe_title}
                  </span>
                )}
              </div>

              <Button
                variant="ghost"
                size="icon"
                aria-label={`Remove ${item.name}`}
                onClick={() => remove(item)}
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default ShoppingList;
