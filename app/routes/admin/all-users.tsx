import {
  ColumnDirective,
  ColumnsDirective,
  GridComponent,
} from "@syncfusion/ej2-react-grids";
import { ButtonComponent } from "@syncfusion/ej2-react-buttons";

import { Header } from "~/components";
import type { Route } from "./+types/all-users";
import { getAllUsers, updateUserRole, createUserByAdmin } from "~/lib/auth/service";
import { cn, formatDate } from "~/lib/utils";
import { useState } from "react";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "All Users" },
    { name: "description", content: "See all users info." },
  ];
}

export async function loader() {
  try {
    const { users, total } = await getAllUsers(10, 0);

    const mappedUsers: UserData[] = users.map((user: any) => ({
      id: user.accountId,
      name: user.name,
      email: user.email,
      imageUrl: user.imageUrl,
      dateJoined: formatDate(user.joinedAt),
      itineraryCreated:
        user.itineraryCount === 0 ? "not available" : user.itineraryCount,
      status: user.status,
    }));

    return { users: mappedUsers, total };
  } catch (error) {
    console.error("Error loading users:", error);
    // Return empty data in case of error
    return { users: [], total: 0 };
  }
}

const AllUsers = ({ loaderData }: Route.ComponentProps) => {
  const { users, total } = loaderData;
  const [usersData, setUsersData] = useState(users);
  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({});
  const [showAddUserForm, setShowAddUserForm] = useState(false);
  const [newUser, setNewUser] = useState({
    email: "",
    name: "",
    role: "user"
  });
  const [formError, setFormError] = useState("");
  const [isCreatingUser, setIsCreatingUser] = useState(false);

  // Handle case where no users are available
  if (!usersData || usersData.length === 0) {
    return (
      <main className="all-users wrapper">
        <Header
          title="Manage Users"
          description="Filter, sort, and access detailed user profiles"
        />
        <div className="flex flex-col items-center justify-center py-20">
          <h2 className="text-xl font-semibold text-gray-700 mb-2">No users found</h2>
          <p className="text-gray-500">There are currently no users to display.</p>
        </div>
      </main>
    );
  }

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      // Set loading state for this user
      setLoadingStates(prev => ({ ...prev, [userId]: true }));
      
      // Update user role
      const updatedUser = await updateUserRole(userId, newRole);
      
      // Update local state
      setUsersData(prevUsers => 
        prevUsers.map(user => 
          user.id === userId 
            ? { ...user, status: updatedUser.role } 
            : user
        )
      );
      
      // Show success message (in a real app, you might use a toast notification)
      console.log(`User role updated to ${newRole}`);
    } catch (error) {
      console.error("Error updating user role:", error);
      // Show error message (in a real app, you might use a toast notification)
      alert("Failed to update user role. Please try again.");
    } finally {
      // Clear loading state for this user
      setLoadingStates(prev => ({ ...prev, [userId]: false }));
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreatingUser(true);
    setFormError("");

    try {
      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(newUser.email)) {
        setFormError("Please enter a valid email address");
        setIsCreatingUser(false);
        return;
      }

      if (!newUser.name.trim()) {
        setFormError("Please enter a name");
        setIsCreatingUser(false);
        return;
      }

      const createdUser = await createUserByAdmin(
        newUser.email,
        newUser.name,
        newUser.role
      );

      // Add the new user to the local state
      setUsersData(prevUsers => [
        {
          id: createdUser.id,
          name: createdUser.name,
          email: createdUser.email,
          imageUrl: createdUser.imageUrl || "/assets/images/david.webp",
          dateJoined: formatDate(createdUser.joinedAt),
          itineraryCreated: "not available",
          status: createdUser.role
        },
        ...prevUsers
      ]);

      // Reset form
      setNewUser({
        email: "",
        name: "",
        role: "user"
      });
      setShowAddUserForm(false);
      
      alert(`User ${createdUser.name} created successfully!`);
    } catch (error: any) {
      console.error("Error creating user:", error);
      setFormError(error.message || "Failed to create user. Please try again.");
    } finally {
      setIsCreatingUser(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setNewUser(prev => ({
      ...prev,
      [name]: value
    }));
  };

  return (
    <main className="all-users wrapper">
      <Header
        title="Manage Users"
        description="Filter, sort, and access detailed user profiles"
      />

      {/* Add User Button */}
      <div className="mb-4">
        <button
          onClick={() => setShowAddUserForm(!showAddUserForm)}
          className="bg-primary-100 hover:bg-primary-500 text-white font-bold py-2 px-4 rounded"
        >
          {showAddUserForm ? "Cancel" : "Add New User"}
        </button>
      </div>

      {/* Add User Form */}
      {showAddUserForm && (
        <div className="bg-white p-6 rounded-lg shadow-md mb-6">
          <h3 className="text-lg font-semibold mb-4">Add New User</h3>
          <form onSubmit={handleAddUser} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email Address
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={newUser.email}
                onChange={handleInputChange}
                required
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-100 focus:border-primary-100"
                placeholder="user@example.com"
              />
            </div>

            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                Full Name
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={newUser.name}
                onChange={handleInputChange}
                required
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-100 focus:border-primary-100"
                placeholder="John Doe"
              />
            </div>

            <div>
              <label htmlFor="role" className="block text-sm font-medium text-gray-700">
                Role
              </label>
              <select
                id="role"
                name="role"
                value={newUser.role}
                onChange={handleInputChange}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-100 focus:border-primary-100"
              >
                <option value="user">User</option>
                <option value="admin">Administrator</option>
              </select>
            </div>

            {formError && (
              <div className="text-red-500 text-sm">{formError}</div>
            )}

            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => setShowAddUserForm(false)}
                className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isCreatingUser}
                className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-primary-100 hover:bg-primary-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-100 disabled:opacity-50"
              >
                {isCreatingUser ? "Creating..." : "Create User"}
              </button>
            </div>
          </form>
        </div>
      )}

      <GridComponent dataSource={usersData} gridLines="None">
        <ColumnsDirective>
          <ColumnDirective
            field="name"
            headerText="Name"
            width="200"
            textAlign="Left"
            template={(props: UserData) => {
              return (
                <div className="flex items-center gap-1.5 px-4">
                  <img
                    src={props.imageUrl || "/assets/images/david.webp"}
                    alt="User"
                    className="rounded-full size-8 aspect-square"
                  />
                  <span>{props.name}</span>
                </div>
              );
            }}
          />

          <ColumnDirective
            field="email"
            headerText="Email Address"
            width="150"
            textAlign="Left"
          />

          <ColumnDirective
            field="dateJoined"
            headerText="Date Joined"
            width="120"
            textAlign="Left"
          />

          <ColumnDirective
            field="itineraryCreated"
            headerText="Itinerary Created"
            width="130"
            textAlign="Left"
          />

          <ColumnDirective
            field="status"
            headerText="Role"
            width="150"
            textAlign="Left"
            template={(props: UserData) => {
              return (
                <div className="flex items-center gap-2">
                  <article
                    className={cn(
                      "status-column",
                      props.status === "user" ? " bg-success-50" : "bg-light-300"
                    )}
                  >
                    <div
                      className={cn(
                        "size-1.5 rounded-full",
                        props.status === "user" ? "bg-success-500" : "bg-gray-500"
                      )}
                    />
                    <h3
                      className={cn(
                        "font-inter text-xs font-medium",
                        props.status === "user"
                          ? "text-success-700"
                          : "text-gray-500"
                      )}
                    >
                      {props.status}
                    </h3>
                  </article>
                  <div className="flex gap-1">
                    {props.status === "user" ? (
                      <ButtonComponent
                        type="button"
                        cssClass="!p-1 !min-w-0 !h-6"
                        disabled={loadingStates[props.id] || false}
                        onClick={() => handleRoleChange(props.id, "admin")}
                      >
                        <span className="text-xs">Make Admin</span>
                      </ButtonComponent>
                    ) : (
                      <ButtonComponent
                        type="button"
                        cssClass="!p-1 !min-w-0 !h-6"
                        disabled={loadingStates[props.id] || false}
                        onClick={() => handleRoleChange(props.id, "user")}
                      >
                        <span className="text-xs">Make User</span>
                      </ButtonComponent>
                    )}
                  </div>
                </div>
              );
            }}
          />
        </ColumnsDirective>
      </GridComponent>
    </main>
  );
};

export default AllUsers;