"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

export function MarkScheduleChangeRead({ id }: { id: string }) {
  const queryClient = useQueryClient();
  useEffect(() => {
    void fetch("/api/schedule/mine", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).then((response) => {
      if (response.ok) void queryClient.invalidateQueries({ queryKey: ["employee-schedule"] });
    }).catch(() => undefined);
  }, [id, queryClient]);
  return null;
}
