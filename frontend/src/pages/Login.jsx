import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, setToken } from "../api/api";
import { Mail, Lock, LogIn } from "lucide-react";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";

const loginSchema = z.object({
  email: z.email({
    error: "Please enter a valid email.",
  }),
  password: z.string().min(1, "Password is required."),
});

function Login() {
  const navigate = useNavigate();

  // api.js leaves this flag when it logs you out because the token expired.
  // The short delay lets the toast container finish mounting first.
  useEffect(() => {
    if (!sessionStorage.getItem("sessionExpired")) return;

    const timer = setTimeout(() => {
      sessionStorage.removeItem("sessionExpired");
      toast.error("Your session expired. Please log in again.");
    }, 150);

    return () => clearTimeout(timer);
  }, []);

  const form = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  async function handleLogin(values) {
    try {
      const data = await api("/auth/login", {
        method: "POST",
        body: { email: values.email, password: values.password },
      });

      setToken(data.access_token);
      toast.success("Logged in successfully.");
      navigate("/home/recipes");
    } catch (error) {
      toast.error(error.message);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary">
      <Card className="w-[400px] border shadow-xl">
        <CardHeader>
          <CardTitle className="text-3xl text-center">Welcome</CardTitle>
        </CardHeader>

        <form onSubmit={form.handleSubmit(handleLogin)}>
          <CardContent className="space-y-5">
            <Controller
              name="email"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="email">
                    <Mail className="h-4 w-4" />
                    Email
                  </FieldLabel>

                  <Input
                    {...field}
                    id="email"
                    type="email"
                    placeholder="Enter your email"
                    className="h-12 text-base"
                    aria-invalid={fieldState.invalid}
                  />

                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <Controller
              name="password"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="password">
                    <Lock className="h-4 w-4" />
                    Password
                  </FieldLabel>

                  <Input
                    {...field}
                    id="password"
                    type="password"
                    placeholder="Enter your password"
                    className="h-12 text-base"
                    aria-invalid={fieldState.invalid}
                  />

                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <Button type="submit" className="w-full gap-2">
              <LogIn className="h-5 w-5" />
              Sign in
            </Button>
          </CardContent>
        </form>

        <CardFooter className="justify-center">
          <p className="text-sm text-muted-foreground">
            Don't have an account?{" "}
            <Link
              to="/register"
              className="font-medium text-primary hover:underline"
            >
              Sign Up
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}

export default Login;
