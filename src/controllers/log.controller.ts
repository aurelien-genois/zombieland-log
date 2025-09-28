import { Request, Response } from "express";
import { prisma } from "../models/index.js";



export function helloWorld(req: Request, res: Response) {
  res.send('Hello, World!');
}

export async function health(_req: Request, res: Response) {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok" });
  } catch (e: any) {
    res.status(503).json({ status: "degraded", error: e?.message ?? String(e) });
  }
}

