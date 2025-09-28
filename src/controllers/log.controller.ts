import { Request, Response } from "express";
import z from "zod";
import { prisma } from "../models/index.js";

const logLevelSchema = z.enum(['error','warn','info','http','verbose','debug','silly']);

const toOptionalDate = z.preprocess((v) => {
  if (v === undefined || v === null) return undefined;
  if (typeof v === "string" && v.trim() === "") return undefined; // 👈 tolère ""
  return v;
}, z.coerce.date());

const insertLogSchema = z.looseObject({
  level: logLevelSchema,
  message: z.string(),
  timestamp: toOptionalDate.optional(),  // 👈 patch
  service: z.string(),
  method: z.string().max(20).optional(),
  url: z.string().optional(),
  status_code: z.number().int().optional(),
  ip: z.string().max(45).optional(),
  user_agent: z.string().optional(),
  stack: z.string().optional(),
});

const queryParamsSearchLogsSchema = z.object({
  level: logLevelSchema.optional(),
  service: z.string().optional(),
  method: z.string().max(20).optional(),
  status_code: z.coerce.number().int().positive().optional(),
  after: z.coerce.date().optional(),
  before: z.coerce.date().optional(),
  q: z.string().optional(),
  limit: z.coerce.number().int().positive().default(100),
});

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

export async function createLog(req: Request, res: Response) {
  try{
    const {
      level,
      message,
      timestamp,
      service,
      method,
      url,
      status_code,
      ip,
      user_agent,
      stack,
      ...rest
    } = insertLogSchema.parse(req.body);
    // Je m'assure que les données récupérées en plus soit simplement du JSON
    const metadata = JSON.parse(JSON.stringify(rest));
    console.log('Received log data:', req.body);

    const logCreated = await prisma.log.create({
      data: {
        level,
        message,
        timestamp,
        service,
        method,
        url,
        status_code,
        ip,
        user_agent,
        stack,
        metadata
      }
    })
    res.status(201).json(logCreated);
  } catch(err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid payload", details: err });
    }
    return res.status(500).json({ error: "Internal Server Error" });
  }  
}

export async function getLogs(req: Request, res: Response) {
  const { 
    level, 
    service, 
    method, 
    status_code, 
    after, 
    before, 
    q, 
    limit
  } = queryParamsSearchLogsSchema.parse(req.query);

  const logs = await prisma.log.findMany({
    where: {
      level,
      service,
      method,
      status_code,
      timestamp: {
        gte: after,
        lte: before
      },
      // Si q est défini, on cherche dans message et url
      // Sinon, on ne fait pas de `OR`
      OR: q ? [
        { message: { contains: q, mode: 'insensitive' } },
        { url: { contains: q, mode: 'insensitive' } },
      ] : undefined
    },
    orderBy: {
      timestamp: 'desc',
    },
    take: limit
  });

  res.json(logs);
}