import type { NextRequest } from "next/server";
import type { CreateUserDto, UserResponseDto } from "@/lib/api/types";
import { applyList, errorResponse } from "@/lib/mock/paginate";
import { newId, store } from "@/lib/mock/store";
import {
  isEmail,
  isStrongPassword,
  PASSWORD_MESSAGE,
  required,
} from "@/lib/mock/validate";

const PATH = "/api/users";

export async function GET(request: NextRequest) {
  const params = new URLSearchParams(request.nextUrl.searchParams);

  // User search spans the full name as well as the email, which the generic
  // per-field search cannot express — apply it here, then let `applyList`
  // handle the role filter, sorting and pagination.
  const needle = params.get("query")?.trim().toLowerCase();
  params.delete("query");

  const rows = needle
    ? store.users.filter(
        (user) =>
          `${user.firstname} ${user.lastname}`.toLowerCase().includes(needle) ||
          user.email.toLowerCase().includes(needle),
      )
    : store.users;

  return Response.json(applyList(rows, params, { defaultSort: "firstname" }));
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as Partial<CreateUserDto>;
  const errors: string[] = [];

  required(body.firstname, "firstname", errors);
  required(body.lastname, "lastname", errors);
  if (!isEmail(body.email)) errors.push("email must be an email");
  if (!isStrongPassword(body.password)) errors.push(PASSWORD_MESSAGE);

  if (errors.length > 0) return errorResponse(400, errors, PATH);

  const user: UserResponseDto = {
    _id: newId(),
    email: body.email as string,
    firstname: body.firstname as string,
    lastname: body.lastname as string,
    role: "user",
  };
  store.users.push(user);

  return Response.json(user, { status: 201 });
}
