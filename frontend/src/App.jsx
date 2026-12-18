import { BrowserRouter, Route, Routes } from "react-router-dom";
import EditRecipe from "./components/EditRecipe";
import ProtectedRoute from "./components/ProtectedRoute";
import Favorites from "./pages/Favorites";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Ratings from "./pages/Ratings";
import RecipeDetails from "./pages/RecipeDetails";
import Recipes from "./pages/Recipes";
import Register from "./pages/Register";
import ShoppingList from "./pages/ShoppingList";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/home" element={<Home />}>
            <Route path="recipes" element={<Recipes />} />
            <Route path="recipes/:id" element={<RecipeDetails />} />
            <Route path="recipes/:id/edit" element={<EditRecipe />} />
            <Route path="ratings" element={<Ratings />} />
            <Route path="favorites" element={<Favorites />} />
            <Route path="shopping-list" element={<ShoppingList />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
