const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  `http://${window.location.hostname}:5003/api`;

export async function getInspections() {
  const response = await fetch(
    `${API_BASE_URL}/inspections`
  );

  if (!response.ok) {
    throw new Error(
      `Failed to fetch inspections: ${response.status}`
    );
  }

  return response.json();
}

export async function getInspectionById(
  inspectionId
) {
  const response = await fetch(
    `${API_BASE_URL}/inspections/${inspectionId}`
  );

  if (!response.ok) {
    throw new Error(
      `Failed to fetch inspection: ${response.status}`
    );
  }

  return response.json();
}

export { API_BASE_URL };