"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, EndpointHint } from "@/components/ui/dialog";
import { Field, TextInput } from "@/components/ui/input";
import { ValidationSummary } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { queryKeys } from "@/lib/api/queries";
import { templatesApi } from "@/lib/api/resources";
import type { TemplateResponseDto } from "@/lib/api/types";
import { toMessages } from "./use-job-trigger";

export function TemplateDialog({
  template,
  onClose,
}: {
  template?: TemplateResponseDto;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const [name, setName] = useState(template?.name ?? "");
  const [repositoryUrl, setRepositoryUrl] = useState(
    template?.repositoryUrl ?? "",
  );
  const [errors, setErrors] = useState<string[]>([]);

  const isEdit = Boolean(template);

  const mutation = useMutation({
    mutationFn: () => {
      const dto = { name: name.trim(), repositoryUrl: repositoryUrl.trim() };
      return template
        ? templatesApi.update(template._id, dto)
        : templatesApi.create(dto);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.templates });
      // A renamed template changes the name carried on every microservice.
      void queryClient.invalidateQueries({
        queryKey: queryKeys.microservices,
      });
      notify(isEdit ? "Template updated" : "Template created");
      onClose();
    },
    onError: (error) => setErrors(toMessages(error)),
  });

  function handleSubmit() {
    if (mutation.isPending) return;
    const next: string[] = [];
    if (!name.trim()) next.push("name should not be empty");
    if (!repositoryUrl.trim().startsWith("http")) {
      next.push("repositoryUrl must be a URL address");
    }
    if (next.length > 0) {
      setErrors(next);
      return;
    }
    setErrors([]);
    mutation.mutate();
  }

  return (
    <Dialog
      open
      onOpenChange={(next) => !next && onClose()}
      title={isEdit ? "Edit template" : "New template"}
      description={
        isEdit
          ? "PATCH sends name and repositoryUrl together."
          : "A template is the repository a microservice is scaffolded from."
      }
      footer={
        <>
          <Button
            variant="primary"
            size="lg"
            loading={mutation.isPending}
            onClick={handleSubmit}
          >
            {mutation.isPending
              ? "Saving…"
              : isEdit
                ? "Save template"
                : "Create template"}
          </Button>
          <Button variant="ghost" size="lg" onClick={onClose}>
            Cancel
          </Button>
          <EndpointHint>
            {isEdit
              ? `PATCH /api/templates/${template?._id}`
              : "POST /api/templates"}
          </EndpointHint>
        </>
      }
    >
      <Field label="Name" htmlFor="template-name" className="mb-4">
        <TextInput
          id="template-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="nestjs-service-template"
        />
      </Field>
      <Field label="Repository URL" htmlFor="template-url">
        <TextInput
          id="template-url"
          mono
          value={repositoryUrl}
          onChange={(e) => setRepositoryUrl(e.target.value)}
          placeholder="https://git.internal/platform/…"
        />
      </Field>

      <ValidationSummary messages={errors} />
    </Dialog>
  );
}
