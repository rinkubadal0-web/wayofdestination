import { z } from "zod";
import superjson from "superjson";
import { Selectable } from "kysely";
import { DocumentTypes, DriverDocuments } from "../../../helpers/schema";

export const schema = z.object({});

export type InputType = z.infer<typeof schema>;

export type OutputType = {
  documentTypes: Selectable<DocumentTypes>[];
  driverDocuments: Selectable<DriverDocuments>[];
};

export const getDriverDocuments = async (
  _body: InputType = {},
  init?: RequestInit
): Promise<OutputType> => {
  const result = await fetch(`/_api/driver/documents/list`, {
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