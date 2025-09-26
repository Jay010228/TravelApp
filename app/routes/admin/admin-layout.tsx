import { Outlet, redirect } from "react-router";
import { SidebarComponent } from "@syncfusion/ej2-react-navigations";

import { getCurrentUser } from "~/lib/auth/service";
import { MobileSidebar, NavItems } from "~/components";

export async function clientLoader() {
  try {
    const user = await getCurrentUser();
    if (!user) return redirect("/sign-in");

    // Restrict to admin users only
    if (user.status !== "admin") {
      // Provide a more informative redirect
      console.log("User is not admin, redirecting to home");
      return redirect("/");
    }

    return user;
  } catch (error) {
    console.error("Error in clientLoader:", error);
    return redirect("/sign-in");
  }
}

const AdminLayout = () => (
  <div className="admin-layout">
    <MobileSidebar />

    <aside className="w-full max-w-[270px] hidden lg:block">
      <SidebarComponent width={270} enableGestures={false}>
        <NavItems />
      </SidebarComponent>
    </aside>

    <aside className="children">
      <Outlet />
    </aside>
  </div>
);

export default AdminLayout;