"use client";

import { Form, Formik } from "formik";
import { FormErrors, TextField } from "@/components/form/fields";
import { Button } from "@/components/ui/button";
import { Dialog, EndpointHint } from "@/components/ui/dialog";
import { mapApiError } from "@/lib/api/errors";
import { usersApi } from "@/lib/api/resources";
import type { User } from "@/lib/api/types";
import { notify } from "@/lib/store/ui.store";
import { invalidateUsers } from "@/lib/store/user.store";
import {
  createUserSchema,
  updateUserSchema,
  type CreateUserValues,
} from "./schemas";

const FORM_ID = "user-form";
const FIELDS = ["firstname", "lastname", "email", "password"];

export function UserDialog({
  user,
  onClose,
}: {
  user?: User;
  onClose: () => void;
}) {
  const isEdit = Boolean(user);

  return (
    <Formik<CreateUserValues>
      initialValues={{
        firstname: user?.firstname ?? "",
        lastname: user?.lastname ?? "",
        email: user?.email ?? "",
        password: "",
      }}
      // On edit the password is optional — an empty one means "keep it".
      validationSchema={isEdit ? updateUserSchema : createUserSchema}
      onSubmit={async (values, helpers) => {
        helpers.setStatus(undefined);
        try {
          const base = {
            firstname: values.firstname,
            lastname: values.lastname,
            email: values.email,
          };
          if (user) {
            await usersApi.update(
              user._id,
              values.password ? { ...base, password: values.password } : base,
            );
          } else {
            await usersApi.create({ ...base, password: values.password });
          }

          invalidateUsers();
          notify(isEdit ? "User updated" : "User created");
          onClose();
        } catch (error) {
          const mapped = mapApiError(error, FIELDS);
          helpers.setErrors(mapped.fields);
          helpers.setTouched(
            Object.fromEntries(FIELDS.map((field) => [field, true])),
            false,
          );
          helpers.setStatus({ form: mapped.form });
        }
      }}
    >
      {(formik) => (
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
                type="submit"
                form={FORM_ID}
                variant="primary"
                size="lg"
                loading={formik.isSubmitting}
              >
                {formik.isSubmitting
                  ? "Saving…"
                  : isEdit
                    ? "Save user"
                    : "Create user"}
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
          <Form id={FORM_ID}>
            <div className="mb-4 grid grid-cols-2 gap-3">
              <TextField
                name="firstname"
                label="First name"
                placeholder="Alice"
                autoComplete="given-name"
              />
              <TextField
                name="lastname"
                label="Last name"
                placeholder="Chen"
                autoComplete="family-name"
              />
            </div>

            <TextField
              name="email"
              label="Email"
              type="email"
              placeholder="alice.chen@example.com"
              autoComplete="email"
              className="mb-4"
            />

            <TextField
              name="password"
              label={isEdit ? "New password (optional)" : "Password"}
              type="password"
              placeholder="••••••••"
              autoComplete="new-password"
              hint="8+ characters with an uppercase letter, a lowercase letter, a number and a symbol."
            />

            <FormErrors />
          </Form>
        </Dialog>
      )}
    </Formik>
  );
}
