import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254, "email is too long")
    .email("Invalid email address"),
  password: z.string().min(1, "Password is required").max(200, "Password is too long"),
});

export type LoginInput = z.infer<typeof loginSchema>;
