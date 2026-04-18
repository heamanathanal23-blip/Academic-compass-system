import type { QueryClient } from "@tanstack/react-query";

const RELATED_QUERY_KEYS = [
  ["students"],
  ["faculty"],
  ["departments"],
  ["analytics"],
  ["alerts"],
];

export async function invalidateAcademicData(queryClient: QueryClient) {
  await Promise.all(
    RELATED_QUERY_KEYS.map((queryKey) =>
      queryClient.invalidateQueries({ queryKey })
    )
  );
}
