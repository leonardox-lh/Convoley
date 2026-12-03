import { describe, expect, it, vi } from "vitest";
import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import type { NewEvent } from "../domain/event";
import { PrismaEventRepository } from "./prisma-event-repository";

const idClash = () =>
  new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
    code: "P2002",
    clientVersion: "test",
  });

const repositoryWith = (create: ReturnType<typeof vi.fn>) =>
  new PrismaEventRepository({ event: { create } } as unknown as PrismaClient);

const event = { teamStructure: null } as unknown as NewEvent;

describe("PrismaEventRepository.create", () => {
  it("tries again with a fresh id when the short id is already taken", async () => {
    const create = vi.fn().mockRejectedValueOnce(idClash()).mockResolvedValueOnce({ id: "aB3x_" });

    await expect(repositoryWith(create).create(event)).resolves.toEqual({ id: "aB3x_" });
    expect(create).toHaveBeenCalledTimes(2);
  });

  it("gives up after a few clashes instead of looping forever", async () => {
    const create = vi.fn().mockRejectedValue(idClash());

    await expect(repositoryWith(create).create(event)).rejects.toThrow("Unique constraint");
    expect(create).toHaveBeenCalledTimes(5);
  });

  it("does not retry other errors", async () => {
    const create = vi.fn().mockRejectedValue(new Error("connection lost"));

    await expect(repositoryWith(create).create(event)).rejects.toThrow("connection lost");
    expect(create).toHaveBeenCalledTimes(1);
  });
});
