import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { apiRouter, seoRoutes } from './routes/api.js';

const here = path.dirname(fileURLToPath(import.meta.url));
export function createApp(){
  const app = express();
  app.use(helmet({contentSecurityPolicy:false,crossOriginEmbedderPolicy:false}));
  app.use(cors({origin:process.env.CLIENT_ORIGIN||true,credentials:true}));
  app.use(express.json({limit:'2mb'}));
  app.use(cookieParser());
  // Lightweight API rate limiting.
  const hits=new Map();
  app.use('/api',(req,res,next)=>{
    const key=req.ip; const now=Date.now();
    const arr=(hits.get(key)||[]).filter(t=>now-t<60e3);
    if(arr.length>600) return res.status(429).json({error:'Too many requests'});
    arr.push(now); hits.set(key,arr); next();
  });
  app.use('/api/v1',apiRouter());
  seoRoutes(app);
  const dist=path.join(here,'../../client/dist');
  const pub=path.join(here,'../../client/public');
  app.use('/images',express.static(path.join(pub,'images')));
  app.use('/fonts',express.static(path.join(pub,'fonts')));
  if(fs.existsSync(dist)){
    app.use(express.static(dist));
    app.use((req,res)=>res.sendFile(path.join(dist,'index.html')));
  } else {
    app.get('/',(req,res)=>res.json({service:'NewsFlow API',note:'Frontend build not present. Run npm run build.'}));
  }
  app.use((err,req,res,next)=>{ console.error(err); res.status(500).json({error:'Internal server error'}); });
  return app;
}
