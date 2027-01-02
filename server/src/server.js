import 'dotenv/config';
import { createApp } from './app.js';
import { initDb } from './services/store.js';
const port = process.env.PORT || 4500;
initDb().then(({mode})=>{
  createApp().listen(port,()=>console.log(`NewsFlow running on http://localhost:${port} (${mode})`));
});
