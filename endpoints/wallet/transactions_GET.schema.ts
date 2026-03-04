import { z } from "zod";
import superjson from "superjson";
import { Selectable } from "kysely";
import { WalletTransactions } from "../../helpers/schema";

export const schema = z.object({
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(20),
});

export type OutputType = {
  transactions: Selectable<WalletTransactions>[];
  total: number;
  page: number;
  totalPages: number;
};

export const getWalletTransactions = async (
  body: z.infer<typeof schema> = { page: 1, limit: 20 },
  init?: RequestInit
): Promise<OutputType> => {
  // For GET requests with query params, we'd typically append to URL, 
  // but Floot framework uses body for schema validation. 
  // However, since Floot only supports POST/GET and the prompt implies standard GET behavior,
  // we'll stick to the pattern provided in guidelines where GET can have a body (or we pass params via query string if we were strictly following REST, but here we follow the framework pattern).
  // Note: The framework guideline says "The endpoint comes with endpoints/<name>.schema.ts and endpoints/<name>.ts".
  // And "Floot only supports POST and GET HTTP methods."
  // We will pass the params as query parameters for GET request to be standard compliant, 
  // but validate them using the schema.
  
  const validatedInput = schema.parse(body);
  const params = new URLSearchParams({
    page: validatedInput.page.toString(),
    limit: validatedInput.limit.toString(),
  });

  const result = await fetch(`/_api/wallet/transactions?${params.toString()}`, {
    method: "GET",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!result.ok) {
    const errorObject = superjson.parse<{ error: string }>(await result.text());
    throw new Error(errorObject.error);
  }
  return superjson.parse<OutputType>(await result.text());
};