import { useNavigate } from "react-router-dom";

function UserRecipeCard({ recipeId, title, category, extra, from }) {
  const navigate = useNavigate();
  return (
    <div
      className="cursor-pointer rounded-xl border bg-card p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-primary hover:shadow-md"
      onClick={() =>
        navigate(`/home/recipes/${recipeId}`, {
          state: { from },
        })
      }
    >
      <div className="space-y-1">
        <h3 className="text-xl font-semibold">{title}</h3>
        <p className="text-muted-foreground">{category}</p>
      </div>

      <div className="mt-5 font-medium text-muted-foreground">{extra}</div>
    </div>
  );
}

export default UserRecipeCard;
