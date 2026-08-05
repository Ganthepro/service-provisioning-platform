"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, EndpointHint } from "@/components/ui/dialog";
import { Field, TextInput } from "@/components/ui/input";
import { ValidationSummary } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { queryKeys } from "@/lib/api/queries";
import { usersApi } from "@/lib/api/resources";
import type { UserResponseDto } from "@/lib/api/types";
import { toMessages } from "./use-job-trigger";

const PASSWORD_RULE =
  "password must be at least 8 characters and contain an uppercase letter, a lowercase letter, a number and a symbol";

function isStrongPassword(value: string) {
  return (
    value.length >= 8 &&
    /[a-z]/.test(value) &&
    /[A-Z]/.test(value) &&
    /[0-9]/.test(value) &&
    /[^A-Za-z0-9]/.test(value)
  );
}

export function UserDialog({
  user,
  onClose,
}: {
  user?: UserResponseDto;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const [firstname, setFirstname] = useState(user?.firstname ?? "");
  const [lastname, setLastname] = useState(user?.lastname ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<string[]>([]);

  const isEdit = Boolean(user);

  const mutation = useMutation({
    mutationFn: () => {
      const base = {
        firstname: firstname.trim(),
        lastname: lastname.trim(),
        email: email.trim(),
      };
      if (user) {
        // An empty password on edit means "keep the current one".
        return usersApi.update(user._id, password ? { ...base, password } : base);
      }
      return usersApi.create({ ...base, password });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.users });
      notify(isEdit ? "User updated" : "User created");
      onClose();
    },
    onError: (error) => setErrors(toMessages(error)),
  });

  function handleSubmit() {
    if (mutation.isPending) return;
    const next: string[] = [];
    if (!firstname.trim()) next.push("firstname should not be empty");
    if (!lastname.trim()) next.push("lastname should not be empty");
    if (!email.includes("@") || email.indexOf("@") < 1) {
      next.push("email must be an email");
    }
    if ((!isEdit || password) && !isStrongPassword(password)) {
      next.push(PASSWORD_RULE);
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
      title={isEdit ? "Edit user" : "New user"}
      description={
        isEdit
          ? "Leave the password blank to keep the current one."
          : "Users are the identities recorded as createdBy and triggeredBy."
      }
      footer={
        <>
          <Button
            variant="primary"
            size="lg"
            loading={mutation.isPending}
            onClick={handleSubmit}
          >
            {mutation.isPending ? "Saving…" : isEdit ? "Save user" : "Create user"}
          </Button>
          <Button variant="ghost" size="lg" onClick={onClose}>
            Cancel
          </Button>
          <EndpointHint>
            {isEdit ? `PATCH /api/users/${user?._id}` : "POST /api/users"}
          </EndpointHint>
        </>
      }
    >
      <div className="mb-4 grid grid-cols-2 gap-3">
        <Field label="First name" htmlFor="user-firstname">
          <TextInput
            id="user-firstname"
            value={firstname}
            onChange={(e) => setFirstname(e.target.value)}
            placeholder="Alice"
            autoComplete="given-name"
          />
        </Field>
        <Field label="Last name" htmlFor="user-lastname">
          <TextInput
            id="user-lastname"
            value={lastname}
            onChange={(e) => setLastname(e.target.value)}
            placeholder="Chen"
            autoComplete="family-name"
          />
        </Field>
      </div>

      <Field label="Email" htmlFor="user-email" className="mb-4">
        <TextInput
          id="user-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="alice.chen@example.com"
          autoComplete="email"
        />
      </Field>

      <Field
        label={isEdit ? "New password (optional)" : "Password"}
        htmlFor="user-password"
        hint="8+ characters with an uppercase letter, a lowercase letter, a number and a symbol."
      >
        <TextInput
          id="user-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          autoComplete="new-password"
        />
      </Field>

      <ValidationSummary messages={errors} />
    </Dialog>
  );
}
