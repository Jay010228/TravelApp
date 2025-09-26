import { ButtonComponent } from "@syncfusion/ej2-react-buttons";
import { Link, redirect, useNavigate } from "react-router";
import { loginWithEmail, createAccount, getToken } from "~/lib/auth/service";
import { useState, useEffect } from "react";

export function meta() {
  return [
    { title: "Sign In" },
    { name: "description", content: "Sign in to Explore the app" },
  ];
}

export async function clientLoader() {
  try {
    const token = getToken();
    if (token) return redirect("/");
  } catch (error) {
    console.error("Error checking authentication:", error);
  }
  return null;
}

const SignIn = () => {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    name: "",
    role: "user", // Add role field with default value
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (isLogin) {
        await loginWithEmail(formData.email, formData.password);
      } else {
        // Pass role when creating account
        await createAccount(formData.email, formData.password, formData.name, formData.role);
      }
      // Redirect to home page after successful authentication
      navigate("/");
    } catch (error: any) {
      console.error("Authentication error:", error);
      setError(error.message || "Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  return (
    <main className="auth">
      <section className="size-full glassmorphism flex-center px-6">
        <div className="sign-in-card">
          <header className="header">
            <Link to="/">
              <img
                src="/assets/icons/logo.svg"
                alt="logo"
                className="size-[30px]"
              />
            </Link>

            <h1 className="p-28-bold text-dark-100">Tourvisto</h1>
          </header>

          <article>
            <h2 className="p-28-semibold text-dark-100 text-center">
              {isLogin ? "Welcome Back!" : "Start Your Travel Journey"}
            </h2>

            <p className="p-18-regular text-center text-gray-100 !leading-7">
              {isLogin
                ? "Sign in to explore AI-generated itineraries and trending destinations"
                : "Create an account to explore AI-generated itineraries, trending destinations, and much more"}
            </p>
          </article>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <input
                type="text"
                name="name"
                placeholder="Full Name"
                value={formData.name}
                onChange={handleInputChange}
                required
                className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            )}

            <input
              type="email"
              name="email"
              placeholder="Email Address"
              value={formData.email}
              onChange={handleInputChange}
              required
              className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <input
              type="password"
              name="password"
              placeholder="Password"
              value={formData.password}
              onChange={handleInputChange}
              required
              minLength={6}
              className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            {!isLogin && (
              <div className="flex flex-col space-y-2">
                <label htmlFor="role" className="text-gray-700 font-medium">
                  Account Type
                </label>
                <select
                  id="role"
                  name="role"
                  value={formData.role}
                  onChange={handleInputChange}
                  className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="user">Regular User</option>
                  <option value="admin">Administrator</option>
                </select>
                <p className="text-sm text-gray-500">
                  Note: Admin accounts require approval from existing administrators.
                </p>
              </div>
            )}

            {error && (
              <p className="text-red-500 text-sm text-center">{error}</p>
            )}

            <ButtonComponent
              type="submit"
              className="button-class !h-11 !w-full"
              disabled={loading}
            >
              <span className="p-18-semibold text-white">
                {loading
                  ? isLogin
                    ? "Signing In..."
                    : "Creating Account..."
                  : isLogin
                    ? "Sign In"
                    : "Create Account"}
              </span>
            </ButtonComponent>
          </form>

          <div className="text-center mt-4">
            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin);
                setError("");
                setFormData({ email: "", password: "", name: "", role: "user" });
              }}
              className="p-16-regular text-gray-600 hover:text-blue-500 underline"
            >
              {isLogin
                ? "Don't have an account? Create one"
                : "Already have an account? Sign in"}
            </button>
          </div>
        </div>
      </section>
    </main>
  );
};

export default SignIn;