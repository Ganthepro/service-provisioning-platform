"use client";

import { useQuery } from "@tanstack/react-query";
import { FilterPicker } from "@/components/ui/filter-picker";
import { Label } from "@/components/ui/input";
import { microserviceLookupOptions } from "@/lib/api/queries";

/**
 * Microservice selector shared by the build, deploy and destroy modals. It is
 * backed by the list endpoint rather than free-text id entry, per §6 of the
 * build brief.
 */
export function ServicePickerField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (id: string) => void;
}) {
  const { data, isLoading } = useQuery(microserviceLookupOptions());
  const services = data?.data ?? [];

  return (
    <div className="mb-[18px]">
      <Label>{label}</Label>
      <FilterPicker
        ariaLabel={label}
        value={value}
        onChange={onChange}
        options={services.map((service) => ({
          value: service._id,
          label: service.name,
          sub: service.template,
        }))}
        filterPlaceholder="Filter microservices"
        emptyMessage={
          isLoading
            ? "Loading microservices…"
            : "No microservice matches that filter."
        }
        maxHeightClassName="max-h-[152px]"
        monoLabel
      />
    </div>
  );
}
