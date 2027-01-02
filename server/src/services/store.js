import mongoose from 'mongoose';
import { buildSeed } from './seed.js';

export const state = buildSeed();
let mongoReady = false;
export const mode = () => mongoReady ? 'mongodb' : 'seeded-store';

// MongoDB persistence: when MONGODB_URI is set, the full editorial state is
// mirrored to a state document (non-destructive: existing records are loaded
// first and never reset). Without it, the seeded in-memory store is used and
// clearly reported by /health.
const StateDoc = mongoose.models.NewsflowState || mongoose.model('NewsflowState', new mongoose.Schema({
  key:{type:String,unique:true}, data:{type:Object}, updatedAt:Date,
},{timestamps:true}));

export async function initDb(){
  const uri = process.env.MONGODB_URI;
  if(!uri) return {mode:'seeded-store'};
  try{
    await mongoose.connect(uri,{serverSelectionTimeoutMS:8000});
    const existing = await StateDoc.findOne({key:'newsflow-state'}).lean();
    if(existing?.data?.articles?.length){
      Object.assign(state, existing.data);
    } else {
      await persist();
    }
    mongoReady = true;
    return {mode:'mongodb'};
  }catch(e){
    console.error('MongoDB connection failed, using seeded store:', e.message);
    return {mode:'seeded-store', error:e.message};
  }
}
let persistTimer=null;
export function persist(){
  if(!mongoReady) return Promise.resolve();
  clearTimeout(persistTimer);
  return new Promise(resolve=>{
    persistTimer=setTimeout(async()=>{
      try{ await StateDoc.updateOne({key:'newsflow-state'},{$set:{data:state,updatedAt:new Date()}},{upsert:true}); }catch(e){ console.error('persist failed',e.message); }
      resolve();
    },250);
  });
}
export const id = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`;
export function audit(user, action, entity, detail=''){
  state.auditLogs.unshift({id:id('audit'),at:new Date().toISOString(),userId:user?.id||'system',userName:user?.name||'System',role:user?.role||'system',action,entity,detail});
  state.auditLogs = state.auditLogs.slice(0,500);
}
export function notify(userId,type,title,body){
  state.notifications.unshift({id:id('notif'),userId,type,title,body,read:false,createdAt:new Date().toISOString()});
}
export function track(type, meta={}){
  state.analyticsEvents.push({id:id('ev'),type,at:new Date().toISOString(),...meta});
  if(state.analyticsEvents.length>20000) state.analyticsEvents.splice(0,5000);
}
