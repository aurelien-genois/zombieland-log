import { Router } from 'express';
import { router as logRouter } from './log.router.js';
import { health, helloWorld } from '../controllers/log.controller.js';

// Le but du router dans le fichier `index.router.ts` est de centraliser tous les routers de l'application.
export const router = Router();

// Pour tester, je vais ajouter une route helloWorld.
router.get('/', helloWorld);

router.get("/health", health);

router.use(logRouter);