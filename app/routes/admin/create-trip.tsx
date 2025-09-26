import { useState } from "react";
import { useNavigate } from "react-router";
import { ButtonComponent } from "@syncfusion/ej2-react-buttons";
import { ComboBoxComponent } from "@syncfusion/ej2-react-dropdowns";
import {
  LayerDirective,
  LayersDirective,
  MapsComponent,
} from "@syncfusion/ej2-react-maps";

import { Header } from "~/components";
import { comboBoxItems, selectItems } from "~/constants";
import { world_map } from "~/constants/world_map";
import type { Route } from "./+types/create-trip";
import { getCurrentUser } from "~/lib/auth/service";
import { cn, formatKey } from "~/lib/utils";

export function meta() {
  return [
    { title: "Create Trip" },
    { name: "description", content: "Create a Personalized Trip" },
  ];
}

export async function loader() {
  try {
    // Use a more reliable endpoint with better error handling
    const response = await fetch("https://restcountries.com/v3.1/all?fields=name,flags,latlng,maps");
    
    if (!response.ok) {
      console.error("Failed to fetch countries:", response.status);
      // Return a fallback list of countries
      return [
        { name: "United States", value: "United States", flag: "🇺🇸" },
        { name: "United Kingdom", value: "United Kingdom", flag: "🇬🇧" },
        { name: "France", value: "France", flag: "🇫🇷" },
        { name: "Germany", value: "Germany", flag: "🇩🇪" },
        { name: "Japan", value: "Japan", flag: "🇯🇵" },
        { name: "Australia", value: "Australia", flag: "🇦🇺" },
        { name: "Canada", value: "Canada", flag: "🇨🇦" },
        { name: "Italy", value: "Italy", flag: "🇮🇹" },
        { name: "Spain", value: "Spain", flag: "🇪🇸" },
        { name: "Brazil", value: "Brazil", flag: "🇧🇷" },
      ];
    }

    const data = await response.json();

    // Ensure data is an array before mapping
    if (!Array.isArray(data)) {
      console.error("Countries API returned non-array data:", data);
      return [];
    }

    return data.map((country: any) => ({
      name: (country.flags?.emoji || "") + " " + (country.name?.common || country.name),
      coordinates: country.latlng || [0, 0],
      value: country.name?.common || country.name,
      openStreetMap: country.maps?.openStreetMaps || "",
    })) as Country[];
  } catch (error) {
    console.error("Error fetching countries:", error);
    // Return a fallback list of countries
    return [
      { name: "United States", value: "United States", flag: "🇺🇸" },
      { name: "United Kingdom", value: "United Kingdom", flag: "🇬🇧" },
      { name: "France", value: "France", flag: "🇫🇷" },
      { name: "Germany", value: "Germany", flag: "🇩🇪" },
      { name: "Japan", value: "Japan", flag: "🇯🇵" },
      { name: "Australia", value: "Australia", flag: "🇦🇺" },
      { name: "Canada", value: "Canada", flag: "🇨🇦" },
      { name: "Italy", value: "Italy", flag: "🇮🇹" },
      { name: "Spain", value: "Spain", flag: "🇪🇸" },
      { name: "Brazil", value: "Brazil", flag: "🇧🇷" },
    ];
  }
}

const CreateTrip = ({ loaderData }: Route.ComponentProps) => {
  const navigate = useNavigate();
  const countries = loaderData as Country[];

  const [formData, setFormData] = useState<TripFormData>({
    country: countries[0]?.name || "",
    travelStyle: "",
    interest: "",
    budget: "",
    duration: 0,
    groupType: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (key: keyof TripFormData, value: string | number) =>
    setFormData({ ...formData, [key]: value });

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);

    if (
      !formData.country ||
      !formData.travelStyle ||
      !formData.interest ||
      !formData.budget ||
      !formData.groupType
    ) {
      setError("Please provide input for all fields");
      setLoading(false);
      return;
    }
    if (formData.duration < 1 || formData.duration > 10) {
      setError("Duration must be between 1 and 10 days");
      setLoading(false);
      return;
    }

    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error("User not authenticated");
      }

      // Get token for API request
      const token = localStorage.getItem("travel_app_token");
      if (!token) {
        throw new Error("Authentication token not found");
      }

      const response = await fetch("/api/create-trip", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}` // Include the auth token
        },
        body: JSON.stringify({
          country: formData.country,
          numberOfDays: formData.duration,
          travelStyle: formData.travelStyle,
          interests: formData.interest,
          budget: formData.budget,
          groupType: formData.groupType,
          userId: user.id,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Failed to generate itinerary: ${response.status}`);
      }

      const result: CreateTripResponse = await response.json();

      if (result?.id) {
        // Navigate to the newly created trip
        navigate(`/trips/${result.id}`);
      } else {
        throw new Error("Failed to generate itinerary");
      }
    } catch (error: any) {
      console.error("Error generating itinerary:", error);
      setError(error.message || "Failed to generate itinerary. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const mapData = [
    {
      country: formData.country,
      color: "#EA382E",
      coordinates:
        countries.find((c: Country) => c.name === formData.country)
          ?.coordinates || [],
    },
  ];

  const countryData = countries.map((country) => ({
    text: country.name,
    value: country.value,
  }));

  return (
    <main className="flex flex-col gap-10 pb-20 wrapper">
      <Header
        title="Add a New Trip"
        description="View and edit AI-generated travel plans"
      />

      <section className="mt-2.5 wrapper-md">
        <form className="trip-form" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="country">Country</label>
            <ComboBoxComponent
              id="country"
              dataSource={countryData}
              fields={{ text: "text", value: "value" }}
              placeholder="Select a Country"
              change={(e: { value: string | undefined }) => {
                if (e.value) {
                  handleChange("country", e.value);
                }
              }}
              className="combo-box"
              allowFiltering={true}
              filtering={(e) => {
                const query = e.text.toLowerCase();
                e.updateData(
                  countries
                    .filter((country) =>
                      country.name.toLowerCase().includes(query)
                    )
                    .map((country) => ({
                      text: country.name,
                      value: country.value,
                    }))
                );
              }}
            />
          </div>

          <div>
            <label htmlFor="duration">Duration</label>
            <input
              id="duration"
              name="duration"
              type="number"
              min="1"
              max="10"
              onChange={(e) => handleChange("duration", Number(e.target.value))}
              placeholder="Enter number of days (e.g., 5, 12)"
              className="form-input placeholder:text-gray-100"
            />
          </div>

          {selectItems.map((key) => (
            <div key={key}>
              <label htmlFor={key}>{formatKey(key)}</label>

              <ComboBoxComponent
                id={key}
                dataSource={comboBoxItems[key].map((item) => ({
                  text: item,
                  value: item,
                }))}
                fields={{ text: "text", value: "value" }}
                placeholder={`Select ${key}`}
                change={(e: { value: string | undefined }) => {
                  if (e.value) {
                    handleChange(key, e.value);
                  }
                }}
                allowFiltering={true}
                filtering={(e) => {
                  const query = e.text.toLowerCase();
                  e.updateData(
                    comboBoxItems[key]
                      .filter((item) => item.toLowerCase().includes(query))
                      .map((item) => ({ text: item, value: item }))
                  );
                }}
                className="combo-box"
              />
            </div>
          ))}

          <div>
            <label htmlFor="location">Location on map</label>
            <MapsComponent>
              <LayersDirective>
                <LayerDirective
                  shapeData={world_map}
                  dataSource={mapData}
                  shapePropertyPath="name"
                  shapeDataPath="country"
                  shapeSettings={{ colorValuePath: "color", fill: "#E5E5E5" }}
                />
              </LayersDirective>
            </MapsComponent>
          </div>

          <div className="bg-gray-200 h-px w-full" />

          {error && (
            <div className="error">
              <p>{error}</p>
            </div>
          )}

          <footer className="px-6 w-full">
            <ButtonComponent
              type="submit"
              className="button-class !h-12 !w-full"
              disabled={loading}
            >
              <img
                src={`/assets/icons/${loading ? "loader.svg" : "magic-star.svg"}`}
                alt="action icon"
                className={cn("size-5", { "animate-spin": loading })}
              />
              <span className="p-16-semibold text-white">
                {loading ? "Generating..." : "Generate Itinerary"}
              </span>
            </ButtonComponent>
          </footer>
        </form>
      </section>
    </main>
  );
};

export default CreateTrip;