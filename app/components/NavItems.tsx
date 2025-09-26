import { Link, NavLink, useLoaderData, useNavigate } from "react-router";
import { logoutUser } from "~/lib/auth/service";
import { sidebarItems } from "~/constants";
import { cn } from "~/lib/utils";

const NavItems = ({ handleClick }: { handleClick?: () => void }) => {
  const user = useLoaderData();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logoutUser();
      navigate("/sign-in");
    } catch (error) {
      console.error("Logout failed:", error);
      // Even if logout fails, redirect to sign-in
      navigate("/sign-in");
    }
  };

  return (
    <section className="nav-items">
      <Link to="/" className="link-logo">
        <img src="/assets/icons/logo.svg" alt="Logo" className="size-[30px]" />
        <h1>Tourvisto</h1>
      </Link>

      <div className="container">
        <nav>
          {sidebarItems.map(({ id, href, icon, label }) => {
            // Only show admin items to admin users
            if (href.startsWith("/dashboard") || href.startsWith("/all-users")) {
              if (user?.status !== "admin") {
                return null;
              }
            }
            
            return (
              <NavLink key={id} to={href}>
                {({ isActive }: { isActive: boolean }) => (
                  <div
                    className={cn("group nav-item", {
                      "bg-primary-100 !text-white": isActive,
                    })}
                    onClick={handleClick}
                  >
                    <img
                      src={icon}
                      alt={label}
                      className={`group-hover:brightness-0 size-5 group-hover:invert ${
                        isActive ? "brightness-0 invert" : "text-dark-200"
                      }`}
                    />
                    {label}
                  </div>
                )}
              </NavLink>
            );
          })}
        </nav>

        <footer className="nav-footer">
          <img src={user?.imageUrl || "/assets/images/david.webp"} alt="user" />

          <article>
            <h2>{user?.name || "User"}</h2>
            <p>{user?.email || "user@example.com"}</p>
            {user?.status === "admin" ? (
              <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                Admin
              </span>
            ) : (
              <span 
                className="text-xs bg-gray-100 text-gray-800 px-2 py-1 rounded cursor-pointer"
                onClick={() => alert("Contact administrator to request admin access")}
                title="Contact administrator to request admin access"
              >
                User
              </span>
            )}
          </article>

          <button onClick={handleLogout} className="cursor-pointer">
            <img
              src="/assets/icons/logout.svg"
              alt="logout"
              className="size-6"
            />
          </button>
        </footer>
      </div>
    </section>
  );
};

export default NavItems;