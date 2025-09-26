import { Outlet, redirect } from "react-router";
import { getCurrentUser } from "~/lib/auth/service";
import RootNavbar from "~/components/RootNavbar";

export async function clientLoader() {
  try {
    const user = await getCurrentUser();
    if (!user) return redirect("/sign-in");

    return user;
  } catch (error) {
    console.error("Error in clientLoader:", error);
    return redirect("/sign-in");
  }
}

const PageLayout = () => {
  return (
    <div className="bg-light-200">
      <RootNavbar />
      <Outlet />
    </div>
  );
};

export default PageLayout;
