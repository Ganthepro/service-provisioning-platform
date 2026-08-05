import type { NextRequest } from "next/server";
import type { UpdateUserDto } from "@/lib/api/types";
import { errorResponse } from "@/lib/mock/paginate";
import { findUser, store } from "@/lib/mock/store";
import {
  isEmail,
  isStrongPassword,
  PASSWORD_MESSAGE,
} from "@/lib/mock/validate";

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/users/[id]">,
) {
  const { id } = await ctx.params;
  const user = findUser(id);
  if (!user) return errorResponse(404, "User not found", `/api/users/${id}`);
  return Response.json(user);
}

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/users/[id]">,
) {
  const { id } = await ctx.params;
  const path = `/api/users/${id}`;
  const user = findUser(id);
  if (!user) return errorResponse(404, "User not found", path);

  const body = (await request.json()) as UpdateUserDto;
  const errors: string[] = [];

  if (body.email !== undefined && !isEmail(body.email)) {
    errors.push("email must be an email");
  }
  if (body.firstname !== undefined && body.firstname === "") {
    errors.push("firstname should not be empty");
  }
  if (body.lastname !== undefined && body.lastname === "") {
    errors.push("lastname should not be empty");
  }
  // Password is optional on update — only validated when a new one is sent.
  if (body.password && !isStrongPassword(body.password)) {
    errors.push(PASSWORD_MESSAGE);
  }
  if (errors.length > 0) return errorResponse(400, errors, path);

  if (body.firstname !== undefined) user.firstname = body.firstname;
  if (body.lastname !== undefined) user.lastname = body.lastname;
  if (body.email !== undefined) user.email = body.email;

  return Response.json(user);
}

export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/users/[id]">,
) {
  const { id } = await ctx.params;
  const index = store.users.findIndex((u) => u._id === id);
  if (index === -1) {
    return errorResponse(404, "User not found", `/api/users/${id}`);
  }
  store.users.splice(index, 1);
  return new Response(null, { status: 204 });
}
