import {
  ChartComponent,
  SeriesCollectionDirective,
  SeriesDirective,
  Inject,
  Category,
  Tooltip,
  DataLabel,
  ColumnSeries,
  SplineAreaSeries,
  Legend, // Add Legend module
} from "@syncfusion/ej2-react-charts";
import {
  ColumnDirective,
  ColumnsDirective,
  GridComponent,
} from "@syncfusion/ej2-react-grids";

import type { Route } from "./+types/dashboard";
import { getAllUsers, getUser } from "~/lib/auth/service";
import { Header, StatsCard, TripCard } from "~/components";
import { getAllTrips } from "~/lib/trips/service";
import { 
  getUsersAndTripsStats,
  getUserGrowthPerDay,
  getTripsByTravelStyle
} from "~/lib/dashboard/service";
import { parseTripData } from "~/lib/utils";
import { tripXAxis, tripyAxis, userXAxis, useryAxis } from "~/constants";

export async function clientLoader() {
  const [
    user,
    dashboardStats,
    trips,
    userGrowth,
    tripsByTravelStyle,
    allUsers,
  ] = await Promise.all([
    getUser(),
    getUsersAndTripsStats(),
    getAllTrips(4, 0),
    getUserGrowthPerDay(),
    getTripsByTravelStyle(),
    getAllUsers(4, 0),
  ]);

  const allTrips = trips.allTrips.map((trip: any) => {
    return {
      id: trip._id,
      name: trip.title,
      description: trip.description || "",
      estimatedPrice: trip.budget ? `$${trip.budget}` : "$0",
      duration: trip.itinerary ? trip.itinerary.length : 1,
      budget: trip.budget ? `$${trip.budget}` : "$0",
      travelStyle: "Adventure",
      interests: "Sightseeing",
      groupType: "Solo",
      country: trip.destination,
      imageUrls: trip.images || ["/assets/images/sample.jpeg"],
      itinerary: trip.itinerary || [],
      bestTimeToVisit: ["Any time"],
      weatherInfo: ["Check local weather"],
      location: {
        city: trip.destination,
        coordinates: [0, 0] as [number, number],
        openStreetMap: "",
      },
      payment_link: "",
    };
  });

  const mappedUsers: UsersItineraryCount[] = allUsers.users.map(
    (user: any) => ({
      imageUrl: user.imageUrl,
      name: user.name,
      count: user.itineraryCount,
    })
  );

  return {
    user,
    dashboardStats,
    allTrips,
    userGrowth,
    tripsByTravelStyle,
    allUsers: mappedUsers,
  };
}

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Travel App" },
    { name: "description", content: "Welcome to Travel App" },
  ];
}

const Dashboard = ({ loaderData }: Route.ComponentProps) => {
  const user = loaderData.user as User | null;
  const { dashboardStats, allTrips, userGrowth, tripsByTravelStyle, allUsers } =
    loaderData;

  const trips = allTrips.map((trip: any) => ({
    imageUrl: trip.imageUrls[0],
    name: trip.name,
    interest: trip.interests,
  }));

  const usersAndTrips = [
    {
      title: "Latest user signups",
      dataSource: allUsers,
      field: "count",
      headerText: "Itinerary Created",
    },
    {
      title: "Trips based on interest",
      dataSource: trips,
      field: "interest",
      headerText: "Interests",
    },
  ];

  return (
    <main className="dashboard wrapper">
      <Header
        title={`Welcome ${user?.name || "Guest"} 👋`}
        description="Track activity, trends, and popular destinations in real time"
        ctaText="Create a trip"
        ctaUrl="/trips/create"
      />

      <section className="flex flex-col gap-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
          <StatsCard
            headerTitle="Total Users"
            total={dashboardStats.totalUsers}
            currentMonthCount={dashboardStats.usersJoined.currentMonth}
            lastMonthCount={dashboardStats.usersJoined.lastMonth}
          />
          <StatsCard
            headerTitle="Total Trips"
            total={dashboardStats.totalTrips}
            currentMonthCount={dashboardStats.tripsCreated.currentMonth}
            lastMonthCount={dashboardStats.tripsCreated.lastMonth}
          />
          <StatsCard
            headerTitle="Active Users Today"
            total={dashboardStats.userRole.total}
            currentMonthCount={dashboardStats.userRole.currentMonth}
            lastMonthCount={dashboardStats.userRole.lastMonth}
          />
        </div>

        <section className="container">
          <h1 className="text-xl font-semibold text-dark-100">Trips</h1>
          <div className="trip-grid">
            {allTrips.map((trip: any) => (
              <TripCard
                key={trip.id}
                id={trip.id}
                name={trip.name!}
                imageUrl={trip.imageUrls[0]}
                location={trip.itinerary?.[0]?.location ?? ""}
                tags={[trip.interests!, trip.travelStyle!]}
                price={trip.estimatedPrice!}
              />
            ))}
          </div>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <ChartComponent
            id="chart-1"
            primaryXAxis={userXAxis}
            primaryYAxis={useryAxis}
            title="User Growth"
            tooltip={{ enable: true }}
            legendSettings={{ visible: true }} // Add legend settings
          >
            <Inject
              services={[
                ColumnSeries,
                SplineAreaSeries,
                Category,
                DataLabel,
                Tooltip,
                Legend, // Include Legend in services
              ]}
            />

            <SeriesCollectionDirective>
              <SeriesDirective
                dataSource={userGrowth}
                xName="day"
                yName="count"
                type="Column"
                name="Column"
                fill="#4784EE"
                columnWidth={0.3}
                cornerRadius={{ topLeft: 10, topRight: 10 }}
              />
              <SeriesDirective
                dataSource={userGrowth}
                xName="day"
                yName="count"
                type="SplineArea"
                name="Wave"
                fill="rgba(71, 132, 238, 0.3)"
                border={{ width: 2, color: "#4784EE" }}
              />
            </SeriesCollectionDirective>
          </ChartComponent>

          <ChartComponent
            id="chart-2"
            primaryXAxis={tripXAxis}
            primaryYAxis={tripyAxis}
            title="Trip Trends"
            tooltip={{ enable: true }}
            legendSettings={{ visible: true }} // Add legend settings
          >
            <Inject services={[ColumnSeries, Category, DataLabel, Tooltip, Legend]} /> {/* Include Legend */}

            <SeriesCollectionDirective>
              <SeriesDirective
                dataSource={tripsByTravelStyle}
                xName="travelStyle"
                yName="count"
                type="Column"
                name="day"
                fill="#4A3AFF"
                cornerRadius={{ topLeft: 10, topRight: 10 }}
                columnWidth={0.3}
              />
            </SeriesCollectionDirective>
          </ChartComponent>
        </section>

        <section className="user-trip wrapper">
          {usersAndTrips.map(
            ({ title, dataSource, field, headerText }, idx) => (
              <div key={idx} className="flex flex-col gap-5">
                <h3 className="p-20-semibold text-dark-100">{title}</h3>

                <GridComponent dataSource={dataSource} gridLines="None">
                  <ColumnsDirective>
                    <ColumnDirective
                      field="name"
                      headerText="Name"
                      width="200"
                      textAlign="Left"
                      template={(props: { imageUrl: string; name: string }) => (
                        <div className="flex items-center gap-1.5 px-4">
                          <img
                            src={props.imageUrl}
                            alt="User"
                            className="rounded-full size-8 aspect-square"
                          />
                          <span>{props.name}</span>
                        </div>
                      )}
                    />

                    <ColumnDirective
                      field={field}
                      headerText={headerText}
                      width="150"
                      textAlign="Left"
                    />
                  </ColumnsDirective>
                </GridComponent>
              </div>
            )
          )}
        </section>
      </section>
    </main>
  );
};

export default Dashboard;